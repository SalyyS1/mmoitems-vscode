import { applyEdits, formatNumber, type Item, type TextEdit } from './items.ts';

export interface ScaleOptions {
    /** Percentage added per level, by stat name. Missing stats keep their value. */
    growth: ReadonlyMap<string, number>;
    levels: number;
    nameFormat: string;
}

const LEVEL_SUFFIX = /_LV(\d+)$/i;

/**
 * Copies the source of an item once per level, so comments and formatting are kept.
 * Growth compounds: each level is calculated from the one before it.
 */
export function scaleItem(text: string, item: Item, options: ScaleOptions): { key: string; text: string }[] {
    const firstLevel = Number(LEVEL_SUFFIX.exec(item.key)?.[1] ?? 1);
    const baseKey = item.key.replace(LEVEL_SUFFIX, '');
    const source = text.slice(item.start, item.end);
    const values = new Map(item.numbers.map(stat => [stat, stat.value]));

    return Array.from({ length: options.levels }, (_, index) => {
        const level = firstLevel + index + 1;
        const key = `${baseKey}_LV${level}`;
        const edits: TextEdit[] = [{ start: item.keyStart, end: item.keyEnd, text: key }];

        if (item.name) {
            const name = options.nameFormat
                .replaceAll('%lv%', () => String(level))
                .replaceAll('%name%', () => item.name!.value);
            edits.push({ start: item.name.start, end: item.name.end, text: `'${name.replaceAll("'", "''")}'` });
        }
        for (const [stat, previous] of values) {
            const percent = options.growth.get(stat.name);
            if (percent) {
                const next = formatNumber(previous * (1 + percent / 100));
                values.set(stat, Number(next));
                edits.push({ start: stat.start, end: stat.end, text: next });
            }
        }

        const local = edits.map(edit => ({ ...edit, start: edit.start - item.start, end: edit.end - item.start }));
        return { key, text: applyEdits(source, local) };
    });
}

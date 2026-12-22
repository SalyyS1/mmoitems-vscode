import { isMap, isScalar, parseDocument, type Pair, type Scalar, type YAMLMap } from 'yaml';

export interface TextEdit {
    start: number;
    end: number;
    text: string;
}

export interface NumericStat {
    name: string;
    value: number;
    start: number;
    end: number;
}

export interface Item {
    key: string;
    keyStart: number;
    keyEnd: number;
    /** Range of the whole entry, without trailing blank lines. */
    start: number;
    end: number;
    base: Record<string, unknown>;
    name?: { value: string; start: number; end: number };
    numbers: NumericStat[];
}

// Numeric keys that identify something, so doing maths on them makes no sense.
const IDENTIFIERS = new Set(['block-id', 'custom-model-data', 'browser-display-idx']);

/** Finds every top-level entry with a `base:` section. Throws if the YAML is invalid. */
export function parseItems(text: string): Item[] {
    const doc = parseDocument(text, { uniqueKeys: false });
    if (doc.errors[0]) {
        throw new Error(doc.errors[0].message.split('\n')[0]);
    }
    if (!isMap(doc.contents)) {
        return [];
    }

    const items: Item[] = [];
    for (const { key, value } of doc.contents.items) {
        if (!isScalar(key) || !key.range || !isMap(value) || !value.range) {
            continue;
        }
        const base = value.get('base');
        if (!isMap(base)) {
            continue;
        }
        const [start, keyEnd] = key.range;
        items.push({
            key: String(key.value),
            keyStart: start,
            keyEnd,
            start,
            end: start + text.slice(start, value.range[1]).trimEnd().length,
            base: base.toJS(doc) as Record<string, unknown>,
            name: findName(base),
            numbers: base.items.flatMap(pair => numericStat(pair) ?? []),
        });
    }
    return items;
}

export function itemAt(items: readonly Item[], offset: number): Item | undefined {
    return items.find(item => offset >= item.start && offset <= item.end);
}

export function applyEdits(text: string, edits: readonly TextEdit[]): string {
    return [...edits]
        .sort((a, b) => b.start - a.start)
        .reduce((result, edit) => result.slice(0, edit.start) + edit.text + result.slice(edit.end), text);
}

export function formatNumber(value: number): string {
    return String(Number(value.toFixed(4)));
}

function findName(base: YAMLMap): Item['name'] {
    const node = base.get('name', true);
    if (!isScalar(node) || typeof node.value !== 'string' || !node.range) {
        return undefined;
    }
    return { value: node.value, start: node.range[0], end: node.range[1] };
}

/** Reads `stat: 5` as well as the `base` value of `stat: { base: 5, scale: 1 }`. */
function numericStat({ key, value }: Pair): NumericStat | undefined {
    const name = String(isScalar(key) ? key.value : key);
    const node = isMap(value) ? value.get('base', true) : value;
    if (IDENTIFIERS.has(name) || !isNumber(node) || !node.range) {
        return undefined;
    }
    return { name, value: node.value, start: node.range[0], end: node.range[1] };
}

function isNumber(node: unknown): node is Scalar<number> {
    return isScalar(node) && typeof node.value === 'number' && Number.isFinite(node.value);
}

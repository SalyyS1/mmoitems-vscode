import { formatNumber, type NumericStat, type TextEdit } from './items.ts';

export type Modifier = (value: number) => number;

/** Parses `+10`, `-5%`, `*1.2`, `/2` and `%10` (short for `+10%`). */
export function parseModifier(input: string): Modifier | undefined {
    const match = /^([+\-*/%])\s*(\d+(?:\.\d+)?)\s*(%?)$/.exec(input.trim());
    if (!match) {
        return undefined;
    }
    const operator = match[1];
    const amount = Number(match[2]);
    const percent = match[3] === '%';

    switch (operator) {
        case '+':
            return value => value + (percent ? (value * amount) / 100 : amount);
        case '-':
            return value => value - (percent ? (value * amount) / 100 : amount);
        case '%':
            return percent ? undefined : value => value + (value * amount) / 100;
        case '*':
            return value => value * (percent ? amount / 100 : amount);
        default:
            return percent || amount === 0 ? undefined : value => value / amount;
    }
}

export function modifyStats(stats: readonly NumericStat[], modifier: Modifier): TextEdit[] {
    return stats.map(({ start, end, value }) => ({ start, end, text: formatNumber(modifier(value)) }));
}

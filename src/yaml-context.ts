export interface KeyLine {
    line: number;
    start: number;
    key: string;
    /** Parent keys, outermost first. */
    path: string[];
}

const KEY = /^(\s*)(['"]?)([^\s'"#:-][^'":]*)\2\s*:(?=\s|$)/;

/** Walks block-style YAML by indentation, so it also works while the document is half typed. */
export function* keyLines(lines: readonly string[]): Generator<KeyLine> {
    const parents: { indent: number; key: string }[] = [];
    for (const [line, text] of lines.entries()) {
        const match = KEY.exec(text);
        if (!match) {
            continue;
        }
        const indent = match[1]!.length;
        const key = match[3]!.trim();
        while (parents.length > 0 && parents.at(-1)!.indent >= indent) {
            parents.pop();
        }
        yield { line, start: indent + match[2]!.length, key, path: parents.map(parent => parent.key) };
        parents.push({ indent, key });
    }
}

/** Parent keys of a line, given its indentation. */
export function parentPath(lines: readonly string[], line: number, indent: number): string[] {
    const path: string[] = [];
    let limit = indent;
    for (let i = line - 1; i >= 0 && limit > 0; i--) {
        const match = KEY.exec(lines[i]!);
        if (match && match[1]!.length < limit) {
            limit = match[1]!.length;
            path.unshift(match[3]!.trim());
        }
    }
    return path;
}

/** Path below `ITEM.base`, or undefined when the path is somewhere else. */
export function pathInItem(path: readonly string[]): string[] | undefined {
    return path[1] === 'base' ? path.slice(2) : undefined;
}

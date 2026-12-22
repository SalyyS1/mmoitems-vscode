const LEGACY_COLORS: Record<string, string> = {
    0: '#000000', 1: '#0000AA', 2: '#00AA00', 3: '#00AAAA', 4: '#AA0000', 5: '#AA00AA', 6: '#FFAA00', 7: '#AAAAAA',
    8: '#555555', 9: '#5555FF', a: '#55FF55', b: '#55FFFF', c: '#FF5555', d: '#FF55FF', e: '#FFFF55', f: '#FFFFFF',
};

const NAMED_COLORS: Record<string, string> = {
    black: '#000000', dark_blue: '#0000AA', dark_green: '#00AA00', dark_aqua: '#00AAAA', dark_red: '#AA0000',
    dark_purple: '#AA00AA', gold: '#FFAA00', gray: '#AAAAAA', grey: '#AAAAAA', dark_gray: '#555555',
    dark_grey: '#555555', blue: '#5555FF', green: '#55FF55', aqua: '#55FFFF', red: '#FF5555',
    light_purple: '#FF55FF', yellow: '#FFFF55', white: '#FFFFFF',
};

type Format = 'bold' | 'italic' | 'underline' | 'strike' | 'obfuscated';

const LEGACY_FORMATS: Record<string, Format> = {
    k: 'obfuscated', l: 'bold', m: 'strike', n: 'underline', o: 'italic',
};

const NAMED_FORMATS: Record<string, Format> = {
    bold: 'bold', b: 'bold', italic: 'italic', i: 'italic', em: 'italic', underlined: 'underline', u: 'underline',
    strikethrough: 'strike', st: 'strike', obfuscated: 'obfuscated', obf: 'obfuscated',
};

const NAMES = [...Object.keys(NAMED_COLORS), ...Object.keys(NAMED_FORMATS), 'reset'].join('|');

const TOKEN = new RegExp(
    [
        '[&§]x(?<spread>(?:[&§][0-9a-f]){6})',
        '[&§]#(?<ampHex>[0-9a-f]{6})',
        '[&§](?<legacy>[0-9a-fk-or])',
        '<#{1,2}(?<tagHex>[0-9a-f]{6})>',
        '<HEX(?<mmoHex>[0-9a-f]{6})>',
        '\\[COLOR=#(?<bbHex>[0-9a-f]{6})\\]',
        '<gradient:(?<gradient>#[0-9a-f]{6}(?::#[0-9a-f]{6})+)>',
        `<(?<open>${NAMES})>`,
        '(?<closeColor></gradient>|</#[0-9a-f]{6}>|\\[/COLOR\\])',
        `</(?<close>${NAMES})>`,
    ].join('|'),
    'gi',
);

/** Renders legacy codes, hex codes and basic MiniMessage tags as HTML. The text itself is escaped. */
export function renderMinecraftText(input: string): string {
    let color: string | undefined;
    let gradient: string | undefined;
    const formats = new Set<Format>();
    let html = '';
    let position = 0;

    const emit = (text: string) => {
        if (text) {
            const style = toCss(color, gradient, formats);
            html += style ? `<span style="${style}">${escapeHtml(text)}</span>` : escapeHtml(text);
        }
    };
    // As in the game, a new colour also clears bold, italic and so on.
    const setColor = (value?: string) => {
        color = value;
        gradient = undefined;
        formats.clear();
    };

    for (const match of input.matchAll(TOKEN)) {
        emit(input.slice(position, match.index));
        position = match.index + match[0].length;

        const groups = match.groups!;
        const hex = groups.spread?.replace(/[&§]/g, '') ?? groups.ampHex ?? groups.tagHex ?? groups.mmoHex ?? groups.bbHex;
        const legacy = groups.legacy?.toLowerCase();
        const open = groups.open?.toLowerCase();
        const close = groups.close?.toLowerCase();

        if (hex) {
            setColor(`#${hex}`);
        } else if (groups.gradient) {
            setColor();
            gradient = groups.gradient.replaceAll(':', ', ');
        } else if (legacy) {
            const format = LEGACY_FORMATS[legacy];
            format ? formats.add(format) : setColor(LEGACY_COLORS[legacy]);
        } else if (open) {
            const format = NAMED_FORMATS[open];
            format ? formats.add(format) : setColor(NAMED_COLORS[open]);
        } else if (close && NAMED_FORMATS[close]) {
            formats.delete(NAMED_FORMATS[close]);
        } else {
            color = undefined;
            gradient = undefined;
        }
    }
    emit(input.slice(position));
    return html;
}

export function escapeHtml(text: string): string {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function toCss(color: string | undefined, gradient: string | undefined, formats: ReadonlySet<Format>): string {
    const css: string[] = [];
    if (color) {
        css.push(`color:${color}`);
    }
    if (gradient) {
        css.push(`background:linear-gradient(to right, ${gradient})`, '-webkit-background-clip:text', 'color:transparent');
    }
    if (formats.has('bold')) {
        css.push('font-weight:bold');
    }
    if (formats.has('italic')) {
        css.push('font-style:italic');
    }
    const lines = [formats.has('underline') && 'underline', formats.has('strike') && 'line-through'].filter(Boolean);
    if (lines.length > 0) {
        css.push(`text-decoration:${lines.join(' ')}`);
    }
    if (formats.has('obfuscated')) {
        css.push('filter:blur(2px)');
    }
    return css.join(';');
}

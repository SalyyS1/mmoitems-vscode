import type { Item } from './items.ts';
import { escapeHtml, renderMinecraftText } from './minecraft-text.ts';

const CSP = "default-src 'none'; img-src https://minecraft.wiki; style-src 'unsafe-inline'";

const STYLE = `
body { background: #1b1b1f; color: #fff; font: 14px/1.5 Minecraft, Consolas, monospace; padding: 12px; }
.item { background: #100010f0; border: 2px solid #2d0a63; border-radius: 3px; box-sizing: border-box;
        margin-bottom: 14px; max-width: 420px; padding: 8px 10px; overflow-wrap: anywhere; }
.name { align-items: center; display: flex; gap: 8px; }
.icon { background: center / contain no-repeat; flex: none; height: 32px; image-rendering: pixelated; width: 32px; }
.id, .material { color: #777; font-size: 12px; }
.section { margin-top: 8px; }
.stat { color: #aaa; }
.value { color: #55ff55; }
.enchant { color: #55ffff; }
.lore { color: #aa00aa; font-style: italic; min-height: 1.5em; }
`;

// Shown in their own place, or not useful on a tooltip.
const HANDLED = new Set(['material', 'name', 'lore', 'enchants', 'ability', 'element', 'custom-model-data']);

export function renderPreview(items: readonly Item[]): string {
    const body = items.map(renderItem).join('') || '<p>No items found. An item needs a <code>base:</code> section.</p>';
    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<style>${STYLE}</style>
</head>
<body>${body}</body>
</html>`;
}

export function titleCase(key: string): string {
    return key
        .toLowerCase()
        .split(/[-_ ]+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

function renderItem({ key, base }: Item): string {
    const material = String(base.material ?? 'UNKNOWN');
    const name = typeof base.name === 'string' ? renderMinecraftText(base.name) : escapeHtml(titleCase(material));
    const lore = Array.isArray(base.lore) ? base.lore : base.lore === undefined ? [] : [base.lore];

    return `<div class="item">
<div class="name"><div class="icon" style="background-image:url('${iconUrl(material)}')"></div><div>${name}
<div class="id">${escapeHtml(key)} · ${escapeHtml(material)}</div></div></div>
${section(statLines(base))}
${section(entries(base.enchants).map(([id, level]) => `<div class="enchant">${escapeHtml(`${titleCase(id)} ${level}`)}</div>`))}
${section(entries(base.ability).map(([, ability]) => abilityLine(ability)))}
${section(lore.map(line => `<div class="lore">${renderMinecraftText(String(line ?? ''))}</div>`))}
</div>`;
}

function statLines(base: Record<string, unknown>): string[] {
    const stats = entries(base)
        .filter(([key]) => !HANDLED.has(key))
        .map(([key, value]) => statLine(titleCase(key), value));
    const elements = entries(base.element).flatMap(([element, values]) =>
        entries(values).map(([key, value]) => statLine(`${titleCase(element)} ${titleCase(key)}`, value)),
    );
    return [...stats, ...elements].filter(line => line !== '');
}

function statLine(label: string, value: unknown): string {
    if (value === true) {
        return `<div class="stat">${escapeHtml(label)}</div>`;
    }
    const { base, scale } = Object.fromEntries(entries(value));
    let shown: string | undefined;
    if (typeof value === 'number' || typeof value === 'string') {
        shown = String(value);
    } else if (typeof base === 'number') {
        shown = scale ? `${base} (+${scale} per level)` : String(base);
    }
    return shown === undefined
        ? ''
        : `<div class="stat">${escapeHtml(label)}: <span class="value">${escapeHtml(shown)}</span></div>`;
}

function abilityLine(ability: unknown): string {
    const { type, mode } = Object.fromEntries(entries(ability));
    return type ? `<div class="stat">${escapeHtml(`${titleCase(String(type))} (${titleCase(String(mode ?? 'no trigger'))})`)}</div>` : '';
}

function section(lines: readonly string[]): string {
    const content = lines.join('');
    return content ? `<div class="section">${content}</div>` : '';
}

function entries(value: unknown): [string, unknown][] {
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : [];
}

/** The wiki names icons like `Invicon_Carrot_on_a_Stick.png`. */
function iconUrl(material: string): string {
    const file = titleCase(material).replace(/ (On|Of|A|And|The|With)(?= )/g, word => word.toLowerCase()).replaceAll(' ', '_');
    return `https://minecraft.wiki/images/Invicon_${encodeURIComponent(file).replaceAll("'", '%27')}.png`;
}

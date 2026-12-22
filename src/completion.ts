import * as vscode from 'vscode';
import { ABILITIES } from './data/abilities.ts';
import { ENCHANTMENTS } from './data/enchantments.ts';
import { MATERIALS } from './data/materials.ts';
import { STATS } from './data/stats.ts';
import { TRIGGERS } from './data/triggers.ts';
import { titleCase } from './preview-html.ts';
import { parentPath, pathInItem } from './yaml-context.ts';

const { CompletionItemKind: Kind } = vscode;

// Tiers from the default item-tiers.yml.
const TIERS = ['TRASH', 'COMMON', 'UNCOMMON', 'RARE', 'VERY_RARE', 'LEGENDARY', 'MYTHICAL', 'EPIC', 'MAGICAL', 'UNIQUE'];

const DYES: Record<string, string> = {
    Red: '255 0 0', Green: '0 255 0', Blue: '0 0 255', Yellow: '255 255 0', Orange: '255 165 0', Purple: '128 0 128',
    Cyan: '0 255 255', Pink: '255 192 203', Teal: '0 128 128', Gray: '128 128 128', Silver: '192 192 192',
};

// These stats hold a section instead of a single value.
const SECTIONS = new Set(['ability', 'commands', 'crafting', 'effects', 'element', 'enchants', 'perm-effects', 'sounds', 'upgrade']);
const LISTS = new Set(['compatible-ids', 'compatible-materials', 'compatible-types', 'gem-sockets', 'lore', 'required-class']);

export const completionProvider: vscode.CompletionItemProvider = {
    provideCompletionItems(document, position) {
        const before = document.lineAt(position).text.slice(0, position.character);
        const [, indent = '', key, typed = ''] = /^(\s*)(?:([\w-]+):\s+)?([\w-]*)$/.exec(before) ?? [];
        if (indent === '') {
            return undefined;
        }
        const lines = document.getText(new vscode.Range(0, 0, position.line, 0)).split(/\r?\n/);
        const path = pathInItem(parentPath(lines, position.line, indent.length));
        if (!path) {
            return undefined;
        }

        const items = key ? values(key, path) : keys(path, document, position.line, indent.length);
        const range = new vscode.Range(position.translate(0, -typed.length), position);
        items.forEach(item => (item.range = range));
        return items;
    },
};

function values(key: string, path: readonly string[]): vscode.CompletionItem[] {
    if (path.length === 0) {
        switch (key) {
            case 'material':
                return simple(MATERIALS, Kind.EnumMember);
            case 'tier':
                return simple(TIERS, Kind.EnumMember);
            case 'dye-color':
                return Object.entries(DYES).map(([name, rgb]) => {
                    const item = new vscode.CompletionItem({ label: name, description: rgb }, Kind.Color);
                    item.insertText = rgb;
                    return item;
                });
        }
    }
    if (path[0] === 'ability' && path.length === 2) {
        if (key === 'type') {
            return simple(Object.keys(ABILITIES), Kind.Function);
        }
        if (key === 'mode') {
            return simple(TRIGGERS, Kind.EnumMember);
        }
    }
    return [];
}

function keys(path: readonly string[], document: vscode.TextDocument, line: number, indent: number): vscode.CompletionItem[] {
    if (path.length === 0) {
        return STATS.map(stat => {
            const item = new vscode.CompletionItem(stat, Kind.Property);
            const next = LISTS.has(stat) ? '\n- ' : SECTIONS.has(stat) ? '\n  ' : ' ';
            item.insertText = `${stat}:${next}`;
            return item;
        });
    }
    if (path[0] === 'enchants' && path.length === 1) {
        return ENCHANTMENTS.map(enchant => {
            const item = new vscode.CompletionItem(enchant, Kind.Property);
            item.insertText = `${enchant}: `;
            return item;
        });
    }
    if (path[0] === 'ability' && path.length === 1) {
        const id = nextAbilityId(document, line, indent);
        return Object.entries(ABILITIES).map(([skill, params]) => abilitySnippet(id, skill, params));
    }
    if (path[0] === 'ability' && path.length === 2) {
        const type = siblings(document, line, indent).get('type') ?? '';
        return ['type', 'mode', ...(ABILITIES[type] ?? [])].map(name => {
            const item = new vscode.CompletionItem(name, Kind.Property);
            item.insertText = `${name}: `;
            return item;
        });
    }
    return [];
}

function abilitySnippet(id: string, skill: string, params: readonly string[]): vscode.CompletionItem {
    // Timer and delay are rarely set by hand, so leave them for the parameter list.
    const shown = params.filter(param => param !== 'timer' && param !== 'delay');
    const lines = [`${id}:`, `  type: ${skill}`, '  mode: ${1|RIGHT_CLICK,LEFT_CLICK,SHIFT_RIGHT_CLICK,SHIFT_LEFT_CLICK,ATTACK,DAMAGED|}'];
    shown.forEach((param, i) => lines.push(`  ${param}: \${${i + 2}:0}`));

    const item = new vscode.CompletionItem({ label: skill, description: titleCase(skill) }, Kind.Snippet);
    item.insertText = new vscode.SnippetString(lines.join('\n'));
    return item;
}

function nextAbilityId(document: vscode.TextDocument, line: number, indent: number): string {
    const used = siblings(document, line, indent);
    let number = 1;
    while (used.has(`ability${number}`)) {
        number++;
    }
    return `ability${number}`;
}

/** Keys with the same parent as the given line. */
function siblings(document: vscode.TextDocument, line: number, indent: number): Map<string, string> {
    const found = new Map<string, string>();
    for (const step of [-1, 1]) {
        for (let i = line + step; i >= 0 && i < document.lineCount; i += step) {
            const text = document.lineAt(i).text;
            const depth = text.search(/\S/);
            if (depth === -1 || depth > indent) {
                continue;
            }
            if (depth < indent) {
                break;
            }
            const match = /^\s*([\w-]+):\s*(\S*)/.exec(text);
            if (match) {
                found.set(match[1]!, match[2]!);
            }
        }
    }
    return found;
}

function simple(labels: readonly string[], kind: vscode.CompletionItemKind): vscode.CompletionItem[] {
    return labels.map(label => new vscode.CompletionItem(label, kind));
}

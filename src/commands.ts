import * as vscode from 'vscode';
import { itemAt, parseItems, type Item, type TextEdit } from './items.ts';
import { modifyStats, parseModifier } from './modify-stats.ts';
import { randomItem, TIER_NAMES, TYPE_NAMES, type Tier } from './random-item.ts';
import { scaleItem } from './scale-item.ts';

const MAX_LEVELS = 100;

export async function modifyStatsCommand(editor: vscode.TextEditor): Promise<void> {
    const { document, selection } = editor;
    const version = document.version;
    const items = parseItems(document.getText());
    const [from, to] = [document.offsetAt(selection.start), document.offsetAt(selection.end)];

    // With nothing selected, change the item under the cursor.
    const stats = selection.isEmpty
        ? (itemAt(items, from)?.numbers ?? [])
        : items.flatMap(item => item.numbers).filter(stat => stat.end > lineStart(document, from) && stat.start < to);
    if (stats.length === 0) {
        throw new Error('No numeric stats here. Select some stats or put the cursor inside an item.');
    }

    const input = await vscode.window.showInputBox({
        title: `Modify ${stats.length} stat${stats.length === 1 ? '' : 's'}`,
        prompt: 'Examples: +10, -5%, *1.2, /2',
        validateInput: value => (parseModifier(value) ? undefined : 'Use +, -, * or / followed by a number. + and - also accept %.'),
    });
    const modifier = input === undefined ? undefined : parseModifier(input);
    if (modifier) {
        await edit(editor, version, modifyStats(stats, modifier));
    }
}

export async function scaleItemCommand(editor: vscode.TextEditor): Promise<void> {
    const { document } = editor;
    const version = document.version;
    const text = document.getText();
    const items = parseItems(text);
    const item = itemUnderCursor(document, items, editor.selection);
    if (!item) {
        throw new Error('Put the cursor inside an item first.');
    }

    const levels = await vscode.window.showInputBox({
        title: `Level up ${item.key}`,
        prompt: 'How many levels to add',
        value: '5',
        validateInput: value =>
            /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= MAX_LEVELS ? undefined : `Enter a number from 1 to ${MAX_LEVELS}.`,
    });
    if (levels === undefined) {
        return;
    }
    const nameFormat = await vscode.window.showInputBox({
        title: `Level up ${item.key}`,
        prompt: 'Name format. %name% is the current name and %lv% is the level.',
        value: '%name% &8[&eLv.%lv%&8]',
    });
    if (nameFormat === undefined) {
        return;
    }

    const growth = new Map<string, number>();
    for (const [index, stat] of item.numbers.entries()) {
        const percent = await vscode.window.showInputBox({
            title: `${stat.name} (${index + 1} of ${item.numbers.length})`,
            prompt: `Percent to add per level. Currently ${stat.value}. Leave empty to keep it.`,
            validateInput: value => (Number.isFinite(Number(value)) ? undefined : 'Enter a number, for example 10.'),
        });
        if (percent === undefined) {
            return;
        }
        growth.set(stat.name, Number(percent));
    }

    const copies = scaleItem(text, item, { growth, levels: Number(levels), nameFormat: nameFormat || '%name%' });
    const existing = new Set(items.map(({ key }) => key));
    const clash = copies.find(({ key }) => existing.has(key));
    if (clash) {
        throw new Error(`${clash.key} already exists in this file.`);
    }
    const added = copies.map(copy => `\n${copy.text}`).join('');
    await edit(editor, version, [{ start: item.end, end: item.end, text: added }]);
}

export async function randomItemCommand(editor: vscode.TextEditor): Promise<void> {
    const { document } = editor;
    const version = document.version;
    const text = document.getText();
    const taken = new Set(parseItems(text).map(({ key }) => key));

    const type = await vscode.window.showQuickPick(TYPE_NAMES, { title: 'Item type' });
    const tier = type && (await vscode.window.showQuickPick(TIER_NAMES, { title: 'Tier' }));
    if (!type || !tier) {
        return;
    }
    const separator = text === '' || text.endsWith('\n') ? '' : '\n';
    await edit(editor, version, [
        { start: text.length, end: text.length, text: separator + randomItem(type, tier as Tier, taken) },
    ]);
    editor.revealRange(new vscode.Range(document.positionAt(text.length), document.positionAt(document.getText().length)));
}

/** Uses the cursor, or the first item inside the selection. */
function itemUnderCursor(document: vscode.TextDocument, items: readonly Item[], selection: vscode.Selection): Item | undefined {
    const [from, to] = [document.offsetAt(selection.start), document.offsetAt(selection.end)];
    return itemAt(items, from) ?? items.find(item => item.start >= from && item.start < to);
}

function lineStart(document: vscode.TextDocument, offset: number): number {
    return document.offsetAt(new vscode.Position(document.positionAt(offset).line, 0));
}

async function edit(editor: vscode.TextEditor, version: number, edits: readonly TextEdit[]): Promise<void> {
    const { document } = editor;
    // The offsets were calculated before the prompts, so they are only good for that version.
    const applied =
        document.version === version &&
        (await editor.edit(builder => {
            for (const { start, end, text } of edits) {
                builder.replace(new vscode.Range(document.positionAt(start), document.positionAt(end)), text);
            }
        }));
    if (!applied) {
        throw new Error('The file changed in the meantime. Nothing was edited, please try again.');
    }
}

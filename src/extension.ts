import * as vscode from 'vscode';
import { modifyStatsCommand, randomItemCommand, scaleItemCommand } from './commands.ts';
import { completionProvider } from './completion.ts';
import { dyeColorProvider } from './dye-colors.ts';
import { showPreview, updatePreview } from './preview-panel.ts';
import { legend, statHighlighter } from './stat-highlighting.ts';

export function activate(context: vscode.ExtensionContext): void {
    const yaml = { language: 'yaml' };
    context.subscriptions.push(
        command('mmoitems.preview', editor => showPreview(editor.document)),
        command('mmoitems.scaleItem', scaleItemCommand),
        command('mmoitems.bulkModify', modifyStatsCommand),
        command('mmoitems.randomItem', randomItemCommand),
        vscode.languages.registerCompletionItemProvider(yaml, completionProvider, ' '),
        vscode.languages.registerColorProvider(yaml, dyeColorProvider),
        vscode.languages.registerDocumentSemanticTokensProvider(yaml, statHighlighter, legend),
        vscode.workspace.onDidChangeTextDocument(updatePreview),
    );
}

function command(id: string, run: (editor: vscode.TextEditor) => void | Promise<void>): vscode.Disposable {
    return vscode.commands.registerCommand(id, async () => {
        const editor = vscode.window.activeTextEditor;
        try {
            if (!editor) {
                throw new Error('Open an MMOItems YAML file first.');
            }
            await run(editor);
        } catch (error) {
            vscode.window.showErrorMessage(`MMOItems: ${error instanceof Error ? error.message : error}`);
        }
    });
}

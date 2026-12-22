import * as vscode from 'vscode';
import { parseItems } from './items.ts';
import { renderPreview } from './preview-html.ts';

const UPDATE_DELAY = 300;

let panel: vscode.WebviewPanel | undefined;
let source: vscode.Uri | undefined;
let timer: NodeJS.Timeout | undefined;

export function showPreview(document: vscode.TextDocument): void {
    const html = renderPreview(parseItems(document.getText()));
    if (!panel) {
        panel = vscode.window.createWebviewPanel('mmoitemsPreview', 'MMOItems Preview', {
            viewColumn: vscode.ViewColumn.Beside,
            preserveFocus: true,
        });
        panel.onDidDispose(() => {
            panel = undefined;
            clearTimeout(timer);
        });
    }
    source = document.uri;
    panel.webview.html = html;
    panel.reveal(undefined, true);
}

export function updatePreview({ document }: vscode.TextDocumentChangeEvent): void {
    if (!panel || document.uri.toString() !== source?.toString()) {
        return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
        try {
            const html = renderPreview(parseItems(document.getText()));
            if (panel) {
                panel.webview.html = html;
            }
        } catch {
            // The YAML is often invalid while typing. Keep the last good preview.
        }
    }, UPDATE_DELAY);
}

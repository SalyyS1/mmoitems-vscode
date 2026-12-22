import * as vscode from 'vscode';
import { STATS } from './data/stats.ts';
import { keyLines, pathInItem } from './yaml-context.ts';

export const legend = new vscode.SemanticTokensLegend(['property']);

const known = new Set(STATS);

/** Colours the stats MMOItems knows, so a misspelled one stands out. */
export const statHighlighter: vscode.DocumentSemanticTokensProvider = {
    provideDocumentSemanticTokens(document) {
        const builder = new vscode.SemanticTokensBuilder(legend);
        for (const { line, start, key, path } of keyLines(document.getText().split(/\r?\n/))) {
            if (known.has(key) && pathInItem(path)?.length === 0) {
                builder.push(line, start, key.length, 0);
            }
        }
        return builder.build();
    },
};

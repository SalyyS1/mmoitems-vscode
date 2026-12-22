import * as vscode from 'vscode';

const DYE_COLOR = /^(\s*dye-color:\s*['"]?)(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})/gm;

export const dyeColorProvider: vscode.DocumentColorProvider = {
    provideDocumentColors(document) {
        return [...document.getText().matchAll(DYE_COLOR)].flatMap(match => {
            const [red, green, blue] = [match[2], match[3], match[4]].map(Number) as [number, number, number];
            if (Math.max(red, green, blue) > 255) {
                return [];
            }
            const range = new vscode.Range(
                document.positionAt(match.index + match[1]!.length),
                document.positionAt(match.index + match[0].length),
            );
            return [new vscode.ColorInformation(range, new vscode.Color(red / 255, green / 255, blue / 255, 1))];
        });
    },

    provideColorPresentations({ red, green, blue }) {
        const rgb = [red, green, blue].map(channel => Math.round(channel * 255)).join(' ');
        return [new vscode.ColorPresentation(rgb)];
    },
};

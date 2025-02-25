import * as vscode from 'vscode';
import * as yaml from 'js-yaml';

export function activate(context: vscode.ExtensionContext) {
    console.log('✅ MMOItems Config Helper is now active!');

    function handleError(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
    //Sugest stats
    const completionProvider = vscode.languages.registerCompletionItemProvider(
        { language: 'yaml', scheme: 'file' },
        {
            provideCompletionItems() {
                const completionItems = [
                    'attack-damage', 'attack-speed', 'defense', 'health', 'mana',
                    'tier', 'enchantments', 'skills'
                ].map(stat => new vscode.CompletionItem(stat, vscode.CompletionItemKind.Property));

                return completionItems;
            }
        },
        ':' // Kích hoạt khi nhập dấu `:`
    );
    //Sugest enchant
    const enchantmentProvider = vscode.languages.registerCompletionItemProvider(
        { language: 'yaml', scheme: 'file' },
        {
            provideCompletionItems(document, position) {
                const lineAbove = document.lineAt(position.line - 1).text;
                if (!lineAbove.includes('enchantments')) return [];

                const enchantments = [
                    'Sharpness', 'Fire Aspect', 'Unbreaking', 'Infinity', 'Power',
                    'Punch', 'Protection', 'Thorns', 'Feather Falling'
                ].map(e => new vscode.CompletionItem(e, vscode.CompletionItemKind.EnumMember));

                return enchantments;
            }
        },
        ':'
    );
    //Sniper
    const snippetProvider = vscode.languages.registerCompletionItemProvider(
        { language: 'yaml', scheme: 'file' },
        {
            provideCompletionItems() {
                const snippet = new vscode.CompletionItem('mmoitem', vscode.CompletionItemKind.Snippet);
                snippet.insertText = new vscode.SnippetString(
                    "name: '&b${1:Item Name}'\n" +
                    "material: ${2:DIAMOND_SWORD}\n" +
                    "lore:\n  - '&7${3:Description}'\n" +
                    "attack-damage: ${4:10.0}\n" +
                    "attack-speed: ${5:1.6}\n" +
                    "enchantments:\n  ${6:Sharpness}: ${7:5}\n"
                );
                snippet.documentation = new vscode.MarkdownString("📌 **Mẫu YAML nhanh cho MMOItems**");

                return [snippet];
            }
        },
        'm' // Kích hoạt khi nhập "mmoitem"
    );

    // 🖼️ MMOItems Simulator
    const previewCommand = vscode.commands.registerCommand('mmoitems.preview', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage("❌ Không có file nào được mở.");
            return;
        }

        const text = editor.document.getText();
        try {
            const yamlData = yaml.load(text) as Record<string, any> | undefined;
            if (!yamlData || typeof yamlData !== 'object') {
                throw new Error("Dữ liệu không hợp lệ!");
            }

            const panel = vscode.window.createWebviewPanel(
                'mmoitemsPreview',
                'MMOItems Simulator',
                vscode.ViewColumn.Beside,
                { enableScripts: true }
            );
            panel.webview.html = getPreviewHtml(yamlData);
        } catch (error) {
            vscode.window.showErrorMessage(`❌ Lỗi YAML: ${handleError(error)}`);
        }
    });

    const PREVIEW_STYLES = `<style>
        @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;500&display=swap');
        body { 
            font-family: 'Roboto', 'Arial', sans-serif;
            background-color: #1e1e1e;
            color: white;
            padding: 20px;
            display: flex;
            flex-direction: column;
            align-items: center;
            line-height: 1.6;
        }
        .tooltip {
            border: 1px solid #333;
            background-color: rgba(21, 21, 21, 0.95);
            padding: 16px;
            width: 300px;
            margin: 10px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
        }
        .title {
            font-size: 16px;
            margin-bottom: 8px;
            font-weight: 500;
            color: #fff;
        }
        .section-header {
            color: #888;
            font-size: 14px;
            margin: 12px 0 4px;
        }
        .stat {
            color: #ff4444;
            margin: 2px 0;
            font-size: 13px;
            display: flex;
            align-items: center;
            gap: 4px;
        }
        .stat.speed { color: #44ff44; }
        .not-bound {
            color: #ff55ff;
            font-style: italic;
            margin-top: 12px;
            text-align: center;
            font-size: 13px;
        }
    </style>`;

    function getPreviewHtml(data: Record<string, any>): string {
        const contentParts: string[] = [PREVIEW_STYLES];
        let content = '';

        for (const key in data) {
            if (data[key]?.base) {
                const item = data[key].base;
                content += `<div class="tooltip">`;

                // Item Name
                if (typeof item.name === 'string') {
                    content += `<div class="title">${convertHexColor(item.name)}</div>`;
                }

                // Type and Tier
                content += `<div class="section-header">TYPE: [${convertHexColor(item.type || 'STAFF')}]\nTIER: [${convertHexColor(item.tier || '1STAR')}]</div>`;

                // Stats Section
                if (item['attack-damage'] || item['attack-speed'] || item.defense || item.health || item.mana) {
                    content += `<div class="section-header">STATS:</div>`;
                    if (item['attack-damage']) {
                        content += `<div class="stat">⚔ ${convertHexColor('Sát thương')} [${convertHexColor(String(item['attack-damage']))}]</div>`;
                    }
                    if (item['attack-speed']) {
                        content += `<div class="stat speed">⚡ ${convertHexColor('Tốc độ đánh')} [${convertHexColor(String(item['attack-speed']))}]</div>`;
                    }
                    if (item.defense) {
                        content += `<div class="stat">🛡 ${convertHexColor('Giáp')} [${convertHexColor(String(item.defense))}]</div>`;
                    }
                    if (item.health) {
                        content += `<div class="stat">❤ ${convertHexColor('Máu')} [${convertHexColor(String(item.health))}]</div>`;
                    }
                    if (item.mana) {
                        content += `<div class="stat">✦ ${convertHexColor('Mana')} [${convertHexColor(String(item.mana))}]</div>`;
                    }
                }

                // Enchantments Section
                if (item.enchantments && Object.keys(item.enchantments).length > 0) {
                    content += `<div class="section-header">ENCHANTMENTS:</div>`;
                    for (const enchant in item.enchantments) {
                        content += `<div class="enchant">✦ ${enchant} ${item.enchantments[enchant]}</div>`;
                    }
                }

                // Elements Section
                const elements = ['wind', 'ice', 'light'].filter(elem => item[elem]);
                if (elements.length > 0) {
                    content += `<div class="section-header">ELEMENTS:</div>`;
                    elements.forEach(elem => {
                        content += `<div class="element">☯ ${elem.toUpperCase()} [${item[elem]}]</div>`;
                    });
                }

                // Not Bound Message
                content += `<div class="not-bound">KHÔNG BỊ RÀNG BUỘC</div>`;

                content += `</div>`;
            }
        }

        return `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body>${content}</body></html>`;
    }

    function convertStatName(stat: string): string {
        const mapping: Record<string, string> = {
            'attack-damage': convertHexColor('&#ff5555⚔️ Sát thương'),
            'attack-speed': convertHexColor('&#55ff55⏩ Tốc độ đánh'),
            'defense': convertHexColor('&#5555ff🛡️ Giáp'),
            'health': convertHexColor('&#ff5555❤️ Máu'),
            'mana': convertHexColor('&#5555ff🔷 Mana')
        };
        return mapping[stat] || stat;
    }

    function convertHexColor(text: string): string {
        return text
            .replace(/&#([0-9a-fA-F]{6})/g, (_, hex) => `<span style="color:#${hex}">`)  // Handle &#RRGGBB format
            .replace(/<#([0-9a-fA-F]{6})>/g, (_, hex) => `<span style="color:#${hex}">`)  // Handle <#RRGGBB> format
            .replace(/&([0-9a-fA-F])/g, (_, code) => `<span style="color:${convertMinecraftColor(code)}">`)  // Handle &0-9a-f format
            .replace(/\{#([0-9a-fA-F]{6})\}/g, (_, hex) => `<span style="color:#${hex}">`)  // Handle {#RRGGBB} format
            .replace(/<\/?span>/g, '') + '</span>';
    }

    function convertMinecraftColor(code: string): string {
        const colors: Record<string, string> = {
            '0': '#000000', '1': '#0000AA', '2': '#00AA00', '3': '#00AAAA',
            '4': '#AA0000', '5': '#AA00AA', '6': '#FFAA00', '7': '#AAAAAA',
            '8': '#555555', '9': '#5555FF', 'a': '#55FF55', 'b': '#55FFFF',
            'c': '#FF5555', 'd': '#FF55FF', 'e': '#FFFF55', 'f': '#FFFFFF'
        };
        return colors[code] || '#FFFFFF';
    }

    // 🔄 Scaling System
    const scaleCommand = vscode.commands.registerCommand('mmoitems.scaleItem', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.selection.isEmpty) {
            vscode.window.showErrorMessage("❌ Hãy bôi đen một item trước khi scale.");
            return;
        }

        const percentInput = await vscode.window.showInputBox({ prompt: "Nhập % tăng cường chỉ số (VD: 100 = x2)" });
        if (!percentInput || isNaN(Number(percentInput))) {
            vscode.window.showErrorMessage("❌ Vui lòng nhập số hợp lệ!");
            return;
        }

        const amountInput = await vscode.window.showInputBox({ prompt: "Nhập số lượng items cần scale (VD: 3)" });
        if (!amountInput || isNaN(Number(amountInput))) {
            vscode.window.showErrorMessage("❌ Vui lòng nhập số lượng hợp lệ!");
            return;
        }

        const baseScaleFactor = (Number(percentInput) / 100);
        const scaleAmount = Number(amountInput);
        const text = editor.document.getText(editor.selection);

        try {
            const yamlData = yaml.load(text) as Record<string, any> | undefined;
            if (!yamlData || typeof yamlData !== 'object') {
                throw new Error("Dữ liệu YAML không hợp lệ!");
            }

            const newYamlData: Record<string, any> = {};
            for (const key in yamlData) {
                if (yamlData[key]?.base) {
                    let previousItem = yamlData[key].base;
                    for (let i = 1; i <= scaleAmount; i++) {
                        const newItemKey = `${key}_${i + 1}`;
                        newYamlData[newItemKey] = JSON.parse(JSON.stringify(yamlData[key]));
                        const newItem = newYamlData[newItemKey].base;
                        const currentScaleFactor = 1 + baseScaleFactor;

                        ['attack-damage', 'attack-speed', 'defense', 'health'].forEach(stat => {
                            if (previousItem[stat] !== undefined) {
                                const baseValue = parseFloat(previousItem[stat]);
                                newItem[stat] = (baseValue * currentScaleFactor).toFixed(2);
                            }
                        });

                        newItem.name = updateItemName(newItem.name, i);
                        previousItem = newItem; // Update previous item for next iteration
                    }
                }
            }

            editor.edit(editBuilder => {
                editBuilder.insert(new vscode.Position(editor.selection.end.line + 2, 0), yaml.dump(newYamlData));
            });

            vscode.window.showInformationMessage(`✅ Đã scale ${scaleAmount} items với chỉ số tăng ${percentInput}%!`);
        } catch (error) {
            vscode.window.showErrorMessage(`❌ Lỗi YAML: ${handleError(error)}`);
        }
    });

    function updateItemName(name: string, levelIncrease: number): string {
        const match = name.match(/Lv\.(\d+)/);
        const currentLevel = match ? Number(match[1]) : 1;
        const newLevel = currentLevel + levelIncrease;
        return name.replace(/(&8\[&elv\.\d+&8\])?$/, ` &8[&elv.${newLevel}&8]`);
    }


    context.subscriptions.push(previewCommand, scaleCommand, completionProvider, enchantmentProvider, snippetProvider);

}

export function deactivate() {}

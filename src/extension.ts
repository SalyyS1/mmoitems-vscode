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

    function getPreviewHtml(data: Record<string, any>): string {
        let content = `<style>
            body { font-family: Arial, sans-serif; background-color: #222; color: white; padding: 10px; }
            .tooltip { border: 2px solid gold; background: #333; padding: 10px; width: 280px; border-radius: 5px; }
            .title { font-size: 16px; font-weight: bold; color: cyan; display: flex; align-items: center; }
            .material-icon { width: 20px; height: 20px; margin-right: 5px; }
            .lore { font-style: italic; color: gray; margin-top: 5px; }
            .stat { color: lightblue; }
            .enchant { color: orange; }
            .tier { font-weight: bold; color: gold; }
        </style>`;

        for (const key in data) {
            if (data[key]?.base) {
                const item = data[key].base;
                const material = item.material || "UNKNOWN";
                const materialIconUrl = `https://minecraft.wiki/images/${material}.png`;

                content += `<div class="tooltip">`;

                // 💠 Hiển thị icon material + tên item
                if (typeof item.name === 'string') {
                    content += `<div class="title">
                                    <img src="${materialIconUrl}" class="material-icon" onerror="this.style.display='none'">
                                    ${convertHexColor(item.name)}
                                </div>`;
                }
                // Kiểm tra xem lore có phải là mảng không
                if (Array.isArray(item.lore)) {
                    content += `<div class="lore">${item.lore.map((line: string) => convertHexColor(line)).join('<br>')}</div>`;
                } else if (typeof item.lore === 'string') {
                    content += `<div class="lore">${convertHexColor(item.lore)}</div>`;
                }

                // 🛡️ Hiển thị stats
                const stats = ['attack-damage', 'attack-speed', 'defense', 'health', 'mana'];
                stats.forEach(stat => {
                    if (item[stat] !== undefined) {
                        const statName = convertStatName(stat);
                        content += `<div class="stat">➜ ${statName}: ${item[stat]}</div>`;
                    }
                });

                // ✨ Hiển thị enchantments
                if (typeof item.enchantments === 'object' && item.enchantments !== null) {
                    content += `<div class="enchant">Enchantments:</div>`;
                    for (const enchant in item.enchantments) {
                        content += `<div class="enchant">- ${enchant} ${item.enchantments[enchant]}</div>`;
                    }
                }

                // ⭐ Hiển thị tier
                if (typeof item.tier === 'string') {
                    content += `<div class="tier">Tier: ${item.tier}</div>`;
                }

                content += `</div><br>`;
            }
        }

        return `<html><body>${content}</body></html>`;
    }



    function convertStatName(stat: string): string {
        const mapping: Record<string, string> = {
            'attack-damage': '⚔️ Sát thương',
            'attack-speed': '⏩ Tốc độ đánh',
            'defense': '🛡️ Giáp',
            'health': '❤️ Máu',
            'mana': '🔷 Mana'
        };
        return mapping[stat] || stat;
    }

    function convertHexColor(text: string): string {
        return text
            .replace(/&#([0-9a-fA-F]{6})/g, (_, hex) => `<span style="color:#${hex}">`)
            .replace(/&([0-9a-fA-F])/g, (_, code) => `<span style="color:${convertMinecraftColor(code)}">`)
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

        const scaleFactor = (Number(percentInput) / 100) + 1;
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
                    const base = yamlData[key].base;
                    let newItemKey = key;

                    for (let i = 1; i <= scaleAmount; i++) {
                        newItemKey = `${key}_${i + 1}`;
                        newYamlData[newItemKey] = JSON.parse(JSON.stringify(yamlData[key]));

                        const newItem = newYamlData[newItemKey].base;
                        ['attack-damage', 'attack-speed', 'defense', 'health'].forEach(stat => {
                            if (newItem[stat] !== undefined) {
                                newItem[stat] = (parseFloat(newItem[stat]) * scaleFactor).toFixed(2);
                            }
                        });

                        newItem.name = updateItemName(newItem.name, i);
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
        const newLevel = match ? Number(match[1]) + levelIncrease : 2;
        return name.replace(/(&8\[&elv\.\d+&8\])?$/, ` &8[&elv.${newLevel}&8]`);
    }


    context.subscriptions.push(previewCommand, scaleCommand, completionProvider, enchantmentProvider, snippetProvider);

}

export function deactivate() {}

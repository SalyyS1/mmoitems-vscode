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
        body { font-family: Minecraft, Arial, sans-serif; background-color: #1a1a1a; color: white; padding: 10px; }
        .tooltip { border: 2px solid #ffd700; background-color: rgba(0, 0, 0, 0.8); padding: 15px; width: 300px; margin: 10px; }
        .title { font-size: 16px; margin-bottom: 8px; }
        .requirements { color: #ff5555; margin: 8px 0; }
        .requirements .class { color: #55ffff; }
        .requirements .level { color: #ffff55; }
        .section-header { color: #aaaaaa; margin: 12px 0 4px 0; }
        .stat { color: #ff5555; margin: 2px 0 2px 8px; }
        .stat.speed { color: #55ff55; }
        .stat.crit { color: #ffff55; }
        .stat.magic { color: #ff55ff; }
        .stat.lifesteal { color: #ff5555; }
        .ability { color: #55ff55; margin: 2px 0 2px 8px; }
        .enchant { color: #ff55ff; margin: 2px 0 2px 8px; }
        .elements { margin-top: 8px; }
        .element { color: #55ffff; margin: 2px 0 2px 8px; }
        .not-bound { color: #aa00aa; font-style: italic; margin-top: 12px; }
        .divider { color: #666666; margin: 8px 0; }
    </style>`;

    function getPreviewHtml(data: Record<string, any>): string {
        const contentParts: string[] = [PREVIEW_STYLES];
        let content = '';

        const statOrder = [
            'tier',
            'elements',
            'enchantments',
            'attack-damage',
            'knockback',
            'recoil',
            'note-weight',
            'attack-speed',
            'arrow-velocity',
            'critical-strike-chance',
            'critical-strike-power',
            'skill-critical-strike-chance',
            'skill-critical-strike-power',
            'range',
            'pvp-damage',
            'pve-damage',
            'magic-damage',
            'defense',
            'max-health',
            'max-mana',
            'movement-speed',
            'lifesteal'
        ];

        for (const key in data) {
            if (data[key]?.base) {
                const item = data[key].base;
                const material = item.material || "UNKNOWN";
                const materialIconUrl = `https://minecraft.wiki/images/${material}.png`;

                content += `<div class="tooltip">`;

                if (typeof item.name === 'string') {
                    content += `<div class="title">${convertHexColor(item.name)}</div>`;
                }

                // Requirements
                content += `<div class="requirements">`;
                if (item.class) {
                    content += `CLASS: <span class="class">${item.class}</span><br>`;
                }
                if (item.level) {
                    content += `LEVEL: <span class="level">${item.level}</span>`;
                }
                content += `</div>`;

                // Type and Tier
                content += `<div class="section-header">TYPE: [STAFF]<br>TIER: [${item.tier || 'NORMAL'}]</div>`;

                // Stats Section following lore-format order
                content += `<div class="section-header">STATS:</div>`;
                
                statOrder.forEach(stat => {
                    if (stat === 'tier' && item.tier) {
                        content += `<div class="divider">&f 뀁</div>`;
                        content += `<div class="stat">[${item.tier}]</div>`;
                    } else if (stat === 'elements' && (item.wind || item.ice || item.light)) {
                        content += `<div class="divider">&f 뀁</div>`;
                        if (item.wind) content += `<div class="element">☯ WIND [${item.wind}]</div>`;
                        if (item.ice) content += `<div class="element">☯ ICE [${item.ice}]</div>`;
                        if (item.light) content += `<div class="element">☯ LIGHT [${item.light}]</div>`;
                    } else if (stat === 'enchantments' && item.enchantments) {
                        content += `<div class="divider">&f 뀁</div>`;
                        for (const enchant in item.enchantments) {
                            content += `<div class="enchant">✦ ${enchant} ${item.enchantments[enchant]}</div>`;
                        }
                    } else if (item[stat]) {
                        let statClass = 'stat';
                        let prefix = '';
                        let suffix = '';
                        
                        switch(stat) {
                            case 'attack-damage':
                                prefix = '⚔ ';
                                break;
                            case 'attack-speed':
                                statClass += ' speed';
                                prefix = '⚡ ';
                                break;
                            case 'critical-strike-chance':
                                statClass += ' crit';
                                prefix = '✧ ';
                                suffix = '%';
                                break;
                            case 'magic-damage':
                                statClass += ' magic';
                                prefix = '✦ ';
                                suffix = '%';
                                break;
                            case 'lifesteal':
                                statClass += ' lifesteal';
                                prefix = '❤ ';
                                suffix = '%';
                                break;
                        }
                        
                        content += `<div class="${statClass}">${prefix}${convertStatName(stat)} [${item[stat]}${suffix}]</div>`;
                    }
                });


                // Abilities Section
                if (item.abilities) {
                    content += `<div class="section-header">ABILITIES:</div>`;
                    for (const ability in item.abilities) {
                        content += `<div class="ability">➤ ${ability}</div>`;
                    }
                }

                // Enchantments Section
                if (item.enchantments) {
                    content += `<div class="section-header">ENCHANTMENTS:</div>`;
                    for (const enchant in item.enchantments) {
                        content += `<div class="enchant">✦ ${enchant} ${item.enchantments[enchant]}</div>`;
                    }
                }

                // Effects
                const effects = ['SPEED', 'JUMP', 'GLOWING'].filter(effect => item[effect.toLowerCase()]);
                if (effects.length > 0) {
                    effects.forEach(effect => {
                        const level = item[effect.toLowerCase()] || 'I';
                        content += `<div class="effects">⚡ ${effect} / ${level}</div>`;
                    });
                }

                // Elements
                const elements = [
                    { name: 'WIND', value: item.wind },
                    { name: 'ICE', value: item.ice },
                    { name: 'LIGHT', value: item.light }
                ].filter(elem => elem.value);

                if (elements.length > 0) {
                    elements.forEach(elem => {
                        content += `<div class="element ${elem.name.toLowerCase()}">☯ ${elem.name} [${elem.value}]</div>`;
                    });
                }

                // Not Bound Message
                content += `<div class="not-bound">KHÔNG BỊ RÀNG BUỘC</div>`;

                // NBT Tags
                if (item.nbt) {
                    content += `<div class="nbt">NBT: ${item.nbt} tag(s)</div>`;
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

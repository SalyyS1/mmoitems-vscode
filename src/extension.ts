import * as vscode from 'vscode';
import * as yaml from 'js-yaml';

export function activate(context: vscode.ExtensionContext) {
    console.log('✅ MMOItems Config Helper is now active!');
    let scaleItemCommand = vscode.commands.registerCommand("mmoitems.scaleItem", async () => {
        vscode.window.showInformationMessage("Scaling MMOItem...");
    });

    let previewCommand = vscode.commands.registerCommand("mmoitems.preview", () => {
        vscode.window.showInformationMessage("Previewing MMOItem...");
    });

    let randomItemCommand = vscode.commands.registerCommand("mmoitems.randomItem", () => {
        vscode.window.showInformationMessage("Generating Random MMOItem...");
    });

    let effectTestCommand = vscode.commands.registerCommand("mmoitems.effectTest", () => {
        vscode.window.showInformationMessage("Testing MMOItem Effect...");
    });

    // 📌 Đăng ký tất cả command vào context
    context.subscriptions.push(scaleItemCommand, previewCommand, randomItemCommand, effectTestCommand);
}



    function dumpYamlWithoutQuotes(data: any): string {
        return yaml.dump(data, {
            schema: yaml.JSON_SCHEMA, // ✅ Sử dụng JSON Schema để giữ số đúng chuẩn
            styles: {
                '!!int': 'decimal',   // ✅ Giữ số nguyên đúng định dạng
                '!!float': 'decimal'  // ✅ Giữ số thực đúng định dạng
            },
            lineWidth: -1 // ✅ Không giới hạn độ dài dòng, tránh lỗi format
        });
    }

    function handleError(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
    const abilityProvider = vscode.languages.registerCompletionItemProvider(
        { language: 'yaml', scheme: 'file' },
        {
            provideCompletionItems(document, position) {
                const lineAbove = document.lineAt(position.line - 1).text.trim();
                const lineCurrent = document.lineAt(position.line).text.trim();

                // ✅ Xác định xem con trỏ đang ở phần ability hay không
                const isAbilitySection = /^ability\d*:/.test(lineAbove) || lineAbove === "ability:";
                const isInsideAbility = /^(\s+)(type|mode|duration|damage|mana|charge|cooldown):/.test(lineCurrent);

                // 🎯 Danh sách ability từ MMOItems
                const abilities = [
                    "Firebolt", "Ice Crystal", "Earthquake", "Sparkle", "Fire Meteor",
                    "Lightning Strike", "Shadow Blink", "Healing Touch", "Poison Nova",
                    "Explosion", "Wind Slash", "Thunder Storm", "Summon Minion",
                    "Teleport", "Blink", "Frost Blast", "Life Drain", "Venom Strike",
                    "Meteor Shower", "Holy Light", "Blood Leech", "Dark Curse",
                    "Whirlwind", "Flame Wave", "Arcane Barrage"
                ];

                // 🏷️ Nếu đang nhập trong phần ability -> Chỉ hiển thị ability
                if (isAbilitySection) {
                    // Lấy số lượng ability đã có trong YAML
                    const text = document.getText();
                    const existingAbilities = text.match(/ability\d*:/g);
                    const abilityIndex = existingAbilities ? existingAbilities.length + 1 : 1;

                    // 🎯 Chọn mode không trùng nhau (LEFT_CLICK, RIGHT_CLICK, SHIFT_LEFT, SHIFT_RIGHT)
                    const modes = ["LEFT_CLICK", "RIGHT_CLICK", "SHIFT_LEFT", "SHIFT_RIGHT"];
                    const usedModes = new Set<string>();

                    // Kiểm tra các mode đã dùng
                    const modeMatches = text.match(/mode: (\w+)/g);
                    if (modeMatches) {
                        modeMatches.forEach(match => usedModes.add(match.split(": ")[1]));
                    }

                    // Chọn mode khả dụng đầu tiên
                    const availableMode = modes.find(mode => !usedModes.has(mode)) || "LEFT_CLICK";

                    return abilities.map(ability => {
                        const item = new vscode.CompletionItem(ability, vscode.CompletionItemKind.Method);
                        item.detail = `🎯 MMOItems Ability: ${ability}`;
                        item.insertText = new vscode.SnippetString(
                            `ability${abilityIndex}:\n` +
                            `  type: ${ability}\n` +
                            `  mode: ${availableMode}\n` +
                            `  duration: \${1|5.0,10.0,15.0|}\n` +
                            `  damage: \${2|2.0,4.0,6.0|}\n` +
                            `  mana: \${3|5.0,10.0,15.0|}\n` +
                            `  charge: \${4|1.5,3.0,4.5|}\n` +
                            `  cooldown: \${5|5.0,10.0,20.0|}`
                        );
                        item.documentation = new vscode.MarkdownString(
                            `📌 **${ability}**\n\n- **Type**: ${ability}\n- **Mode**: ${availableMode}\n- **Cooldown**: \`5-20s\`\n- **Damage**: \`2.0 - 6.0\`\n- **Mana Cost**: \`5 - 15\`\n\n*Tùy chỉnh thông số theo nhu cầu.*`
                        );
                        return item;
                    });
                }

                // 🔄 Nếu đang ở bên trong ability (type, mode, cooldown,...) thì chỉ hiển thị thuộc tính của ability
                if (isInsideAbility) {
                    const abilityAttributes = [
                        "type", "mode", "duration", "damage", "mana", "charge", "cooldown"
                    ].map(attr => new vscode.CompletionItem(attr, vscode.CompletionItemKind.Property));

                    return abilityAttributes;
                }

                // 🚫 Nếu không phải ability, không hiển thị gì
                return [];
            }
        },
        ':' // Kích hoạt khi nhập dấu ":"
    );




    const randomItemCommand = vscode.commands.registerCommand('mmoitems.randomItem', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage("❌ Không có file nào được mở.");
            return;
        }

        // Chọn cấp độ vật phẩm
        const rarity = await vscode.window.showQuickPick(["common", "rare", "epic", "legendary"], {
            placeHolder: "Chọn cấp độ vật phẩm"
        });

        if (!rarity) {
            vscode.window.showErrorMessage("❌ Bạn chưa chọn cấp độ vật phẩm!");
            return;
        }

        // Chọn loại vật phẩm (Material)
        const material = await vscode.window.showQuickPick([
            "SWORD", "AXE", "BOW", "STAFF", "HELMET", "CHESTPLATE", "LEGGINGS", "BOOTS",
            "SHIELD", "CONSUMABLE", "MATERIAL", "GEM"
        ], { placeHolder: "Chọn loại vật phẩm" });

        if (!material) {
            vscode.window.showErrorMessage("❌ Bạn chưa chọn loại vật phẩm!");
            return;
        }

        // ✅ Tạo vật phẩm ngẫu nhiên
        const newItem = generateRandomItem(rarity, material);

        // ✅ Xuất YAML đúng chuẩn, không có dấu nháy đơn
        const yamlData = dumpYamlWithoutQuotes(newItem);

        // ✅ Thêm vào file YAML
        editor.edit(editBuilder => {
            editBuilder.insert(new vscode.Position(editor.selection.end.line + 2, 0), yamlData);
        });

        vscode.window.showInformationMessage(`✅ Đã tạo vật phẩm ngẫu nhiên (${rarity}, ${material})!`);
    });




    function generateRandomItem(rarity: string, material: string) {
        const itemID = `ITEM_${Math.floor(Math.random() * 1000)}`;
        const itemName = getRandomPrefix() + " " + getRandomBaseName(material) + " " + getRandomSuffix();
        const baseStats = getBaseStats(rarity, material);
        const enchantments = getRandomEnchantments(rarity);
        const abilities = getRandomAbilities(material);
        const lore = getRandomLore(material);

        return {
            [itemID]: {
                base: {
                    material: material,
                    name: itemName,
                    tier: rarity.toUpperCase(),
                    unbreakable: true,
                    hide_enchants: true,
                    ...baseStats,
                    enchantments,
                    ability: abilities,
                    lore
                }
            }
        };
    }

    // 🛠 Fix kiểu số (int/float) bị YAML nhận sai
    function getBaseStats(rarity: string, material: string) {
        const multiplier = { common: 1, rare: 1.5, epic: 2, legendary: 3 }[rarity] || 1;

        const statsByMaterial: Record<string, string[]> = {
            "SWORD": ["attack-damage", "physical-damage", "attack-speed"],
            "AXE": ["attack-damage", "critical-strike-power", "attack-speed"],
            "BOW": ["attack-damage", "arrow-velocity", "range"],
            "STAFF": ["magic-damage", "mana-cost", "skill-critical-strike-power"],
            "HELMET": ["max-health", "knockback-resistance", "magic-damage-reduction"],
            "CHESTPLATE": ["armor", "defense", "pve-damage-reduction"],
            "LEGGINGS": ["armor", "movement-speed", "stamina-regeneration"],
            "BOOTS": ["movement-speed", "fall-damage-reduction", "jump-strength"],
            "SHIELD": ["block-power", "block-rating", "parry-rating"],
            "CONSUMABLE": ["restore-health", "restore-mana", "cooldown-reduction"],
            "MATERIAL": ["durability", "mining-efficiency", "autosmelt"]
        };

        let stats: Record<string, number> = {};
        (statsByMaterial[material] || []).forEach(stat => {
            stats[stat] = parseFloat((Math.random() * 10 * multiplier).toFixed(2)); // Loại bỏ nháy đơn
        });

        return stats;
    }



function getRandomEnchantments(rarity: string) {
    const allEnchantments = [
        "Sharpness", "Unbreaking", "Fire Aspect", "Efficiency", "Looting",
        "Protection", "Thorns", "Power", "Punch", "Infinity"
    ];
    const numEnchant = { common: 1, rare: 2, epic: 3, legendary: 4 }[rarity] || 1;
    const result: Record<string, number> = {};

    for (let i = 0; i < numEnchant; i++) {
        const enchant = allEnchantments[Math.floor(Math.random() * allEnchantments.length)];
        result[enchant] = Math.ceil(Math.random() * 5);
    }

    return result;
}

function getRandomAbilities(material: string) {
    const abilitiesByMaterial: Record<string, string[]> = {
        "SWORD": ["Power Strike", "Bleed", "Lifesteal"],
        "AXE": ["Armor Break", "Reckless Swing"],
        "BOW": ["Piercing Arrow", "Multi-Shot"],
        "STAFF": ["Fireball", "Chain Lightning"],
        "HELMET": ["Mana Shield", "Health Boost"],
        "CHESTPLATE": ["Thorns", "Fortress"],
        "LEGGINGS": ["Sprint Boost", "Evasion"],
        "BOOTS": ["Double Jump", "Feather Fall"],
        "SHIELD": ["Block Mastery", "Parry"],
        "CONSUMABLE": ["Regeneration", "Mana Restore"],
        "MATERIAL": ["Refining", "Crafting Efficiency"]
    };

    let abilities: Record<string, any> = {};
    let abilityCount = 1;
    const modes = ["LEFT_CLICK", "RIGHT_CLICK", "SHIFT_LEFT", "SHIFT_RIGHT"];
    let usedModes = new Set<string>();

    (abilitiesByMaterial[material] || []).forEach(ability => {
        // 🔥 Chọn mode không trùng nhau
        let availableMode = modes.find(mode => !usedModes.has(mode)) || "LEFT_CLICK";
        usedModes.add(availableMode);

        abilities[`ability${abilityCount}`] = {
            type: ability,
            mode: availableMode,
            duration: parseFloat((Math.random() * 10).toFixed(1)), // ✅ Bỏ dấu nháy khỏi số
            damage: parseFloat((Math.random() * 5).toFixed(1)),
            mana: parseFloat((Math.random() * 10).toFixed(1)),
            charge: parseFloat((Math.random() * 5).toFixed(1)),
            cooldown: parseFloat((Math.random() * 15 + 5).toFixed(1))
        };

        abilityCount++;
    });

    return abilities;
}


function getRandomLore(material: string) {
    const loreSamples: Record<string, string[]> = {
        "SWORD": [
            "&eKỹ năng đặc biệt: &6Cường hóa &310s ⌛ &96.0 ★",
            "&7Chuột phải để cường hóa &f3 &7đòn",
            "&7đánh kế tiếp của bạn, gây thêm",
            "&7&c2.0 sát thương vật lí&7."
        ],
        "BOW": ["&eBắn xuyên qua mục tiêu", "&7Tăng 15% tốc độ bắn"],
        "STAFF": ["&eDùng phép thuật để thi triển sức mạnh"],
        "CONSUMABLE": ["&eHồi phục sinh lực", "&7Dùng để chữa trị nhanh"]
    };

    return loreSamples[material] || ["&7Vật phẩm huyền bí..."];
}

function getRandomPrefix() {
    const prefixes = ["Ancient", "Mystic", "Cursed", "Divine"];
    return prefixes[Math.floor(Math.random() * prefixes.length)];
}

function getRandomBaseName(material: string) {
    return material.charAt(0) + material.slice(1).toLowerCase();
}

function getRandomSuffix() {
    const suffixes = ["of Doom", "of Power", "of the Gods", "of Shadows"];
    return suffixes[Math.floor(Math.random() * suffixes.length)];
}





    //Sugest stats
    const completionProvider = vscode.languages.registerCompletionItemProvider(
        { language: 'yaml', scheme: 'file' },
        {
            provideCompletionItems() {
                const stats = [
                    // ⚔️ Weapon Stats
                    'attack-damage', 'attack-speed', 'critical-strike-chance', 'critical-strike-power',
                    'skill-critical-strike-chance', 'skill-critical-strike-power', 'range', 'arrow-velocity',

                    // 🛡️ Armor Stats
                    'block-power', 'block-rating', 'block-cooldown-reduction', 'dodge-rating',
                    'dodge-cooldown-reduction', 'parry-rating', 'parry-cooldown-reduction',
                    'armor', 'armor-toughness', 'knockback-resistance', 'max-health', 'movement-speed',

                    // 🔥 Extra Damage
                    'pve-damage', 'pvp-damage', 'magic-damage', 'weapon-damage',
                    'undead-damage', 'skill-damage', 'physical-damage', 'projectile-damage',

                    // 🛡️ Damage Reduction
                    'defense', 'damage-reduction', 'fall-damage-reduction', 'fire-damage-reduction',
                    'magic-damage-reduction', 'projectile-damage-reduction', 'physical-damage-reduction',
                    'pve-damage-reduction', 'pvp-damage-reduction',

                    // ⚡ RPG Stats
                    'health-regeneration', 'max-mana', 'mana-regeneration', 'max-stamina',
                    'stamina-regeneration', 'cooldown-reduction', 'additional-experience',

                    // 🏗️ 1.20.2+ Attributes
                    'block-break-speed', 'block-interaction-range', 'entity-interaction-range',
                    'fall-damage-multiplier', 'gravity', 'jump-strength', 'max-absorption',
                    'safe-fall-distance', 'scale', 'step-height', 'burning-time',
                    'explosion-knockback-resistance', 'mining-efficiency', 'movement-efficiency',
                    'oxygen-bonus', 'sneaking-speed', 'submerged-mining-speed', 'sweeping-damage-ratio',
                    'water-movement-efficiency',

                    // 🛠️ Extra Options
                    'perm-effects', 'commands', 'item-cooldown', 'arrow-potion-effects',

                    // 🍖 Consumables
                    'restore-health', 'restore-food', 'restore-saturation', 'restore-mana',
                    'restore-stamina', 'effects', 'repair', 'repair-percent', 'can-identify',
                    'can-deconstruct', 'can-deskin', 'success-rate', 'max-consume',

                    // 💎 Gem Stones
                    'gem-stone-lore', 'gem-sockets.empty', 'gem-sockets.filled',

                    // 👻 Soulbound
                    'soulbinding-chance', 'soulbound-break-chance', 'soulbound-level',

                    // ⚒️ Tools
                    'autosmelt', 'bouncing-crack', 'pickaxe-power', 'durability',

                    // 🏷️ General MMOItems Properties
                    'item-type', 'tier', 'required-class', 'required-level',

                    // 🔥 MMOCore Attributes
                    'required-dexterity', 'required-strength', 'required-intelligence',
                    'additional-dexterity', 'additional-strength', 'additional-intelligence',

                    // 🏗️ MMOCore Professions
                    'profession-alchemy', 'profession-enchanting', 'profession-farming',
                    'profession-fishing', 'profession-mining', 'profession-smelting',
                    'profession-smithing', 'profession-woodcutting',

                    // 🦸 Heroes Stats
                    'required-secondary-hero-level',

                    // ⚡ Elemental Stats
                    'element.damage', 'element.damage-percent', 'element.defense',
                    'element.defense-percent', 'element.weakness',

                    // 🍀 Custom Stats
                    'custom-myluck'
                ];

                return stats.map(stat => new vscode.CompletionItem(stat, vscode.CompletionItemKind.Property));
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

                // 📌 Danh sách TẤT CẢ enchantments trong Minecraft
                const enchantments = [
                    // ⚔️ Combat Enchantments
                    'Sharpness', 'Smite', 'Bane of Arthropods', 'Fire Aspect', 'Knockback',
                    'Looting', 'Sweeping Edge',

                    // 🛡️ Armor Enchantments
                    'Protection', 'Fire Protection', 'Blast Protection', 'Projectile Protection',
                    'Thorns', 'Respiration', 'Aqua Affinity', 'Depth Strider', 'Frost Walker',
                    'Soul Speed', 'Feather Falling', 'Swift Sneak',

                    // 🔨 Tool Enchantments
                    'Efficiency', 'Unbreaking', 'Fortune', 'Silk Touch', 'Mending', 'Curse of Vanishing',

                    // 🎯 Bow Enchantments
                    'Power', 'Punch', 'Flame', 'Infinity',

                    // 🏹 Crossbow Enchantments
                    'Multishot', 'Piercing', 'Quick Charge',

                    // 🔱 Trident Enchantments
                    'Loyalty', 'Riptide', 'Channeling', 'Impaling',

                    // 🎣 Fishing Rod Enchantments
                    'Lure', 'Luck of the Sea'
                ].map(e => new vscode.CompletionItem(e, vscode.CompletionItemKind.EnumMember));

                return enchantments;
            }
        },
        ':' // Kích hoạt khi nhập dấu `:`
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
        .tooltip { border: 2px solid gold; background: #333; padding: 12px; width: 320px; border-radius: 8px; }
        .title { font-size: 18px; font-weight: bold; color: cyan; display: flex; align-items: center; margin-bottom: 8px; }
        .material-icon { width: 24px; height: 24px; margin-right: 6px; }
        .lore { font-style: italic; color: #bbb; margin-top: 6px; border-top: 1px solid rgba(255, 255, 255, 0.2); padding-top: 4px; }
        .stat { color: lightblue; margin-top: 4px; }
        .enchant { color: orange; margin-top: 4px; }
        .tier { font-weight: bold; color: gold; margin-top: 6px; }
        .separator { border-top: 1px solid rgba(255, 255, 255, 0.2); margin: 6px 0; }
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

            // 🔷 Hiển thị loại vật phẩm
            content += `<div class="stat"><strong>🔹 Material:</strong> ${material}</div>`;

            // 🏷️ Hiển thị tier
            if (typeof item.tier === 'string') {
                content += `<div class="tier">Tier: ${item.tier}</div>`;
            }

            // ✨ Hiển thị lore
            if (Array.isArray(item.lore)) {
                content += `<div class="lore">${item.lore.map((line: string) => convertHexColor(line)).join('<br>')}</div>`;
            } else if (typeof item.lore === 'string') {
                content += `<div class="lore">${convertHexColor(item.lore)}</div>`;
            }

            content += `<div class="separator"></div>`;

            // 🛡️ Hiển thị stats đầy đủ
            Object.keys(item).forEach(stat => {
                if (statMappings[stat]) {
                    content += `<div class="stat">${statMappings[stat].icon} ${convertHexColor(statMappings[stat].display)}: ${item[stat]}</div>`;
                }
            });

            content += `<div class="separator"></div>`;

            // ✨ Hiển thị enchantments
            if (typeof item.enchantments === 'object' && item.enchantments !== null) {
                content += `<div class="enchant">🔮 <strong>Enchantments:</strong></div>`;
                for (const enchant in item.enchantments) {
                    content += `<div class="enchant">- ${enchant} ${item.enchantments[enchant]}</div>`;
                }
            }

            content += `</div><br>`;
        }
    }

    return `<html><body>${content}</body></html>`;
}

// 🏷️ **Mapping stats với màu sắc và biểu tượng**
const statMappings: Record<string, { display: string; icon: string }> = {
    // ⚔️ Weapon Stats
    "attack-damage": { display: "Sát thương", icon: "⚔️" },
    "attack-speed": { display: "Tốc độ đánh", icon: "⏩" },
    "critical-strike-chance": { display: "Tỉ lệ chí mạng", icon: "🔥" },
    "critical-strike-power": { display: "Sát thương chí mạng", icon: "💥" },
    "range": { display: "Tầm đánh", icon: "🎯" },
    "arrow-velocity": { display: "Tốc độ mũi tên", icon: "🏹" },

    // 🛡️ Armor Stats
    "block-power": { display: "Đỡ đòn", icon: "🛡️" },
    "block-rating": { display: "Tỉ lệ đỡ", icon: "📊" },
    "max-health": { display: "Sinh lực", icon: "❤️" },
    "armor": { display: "Giáp", icon: "🛡️" },
    "movement-speed": { display: "Tốc độ di chuyển", icon: "🚀" },

    // 🔥 Extra Damage
    "pve-damage": { display: "Sát thương quái", icon: "👹" },
    "pvp-damage": { display: "Sát thương người chơi", icon: "⚔️" },
    "magic-damage": { display: "Sát thương phép", icon: "✨" },
    "physical-damage": { display: "Sát thương vật lý", icon: "💀" },

    // 🛡️ Damage Reduction
    "defense": { display: "Kháng sát thương", icon: "🛡️" },
    "fire-damage-reduction": { display: "Kháng lửa", icon: "🔥" },
    "projectile-damage-reduction": { display: "Kháng mũi tên", icon: "🏹" },

    // ⚡ RPG Stats
    "health-regeneration": { display: "Hồi máu", icon: "❤️‍🩹" },
    "max-mana": { display: "Mana tối đa", icon: "🔷" },
    "mana-regeneration": { display: "Hồi mana", icon: "🔄" },
    "stamina-regeneration": { display: "Hồi thể lực", icon: "⚡" },

    // 🛠️ Extra Options
    "item-cooldown": { display: "Thời gian hồi", icon: "⏳" },
    "restore-health": { display: "Hồi máu", icon: "🩸" },
    "restore-mana": { display: "Hồi mana", icon: "🔷" },
    "success-rate": { display: "Tỉ lệ thành công", icon: "🎲" }
};

// 📜 **Chuyển đổi màu HEX**
function convertHexColor(text: string): string {
    // Chuyển mã HEX (&#[0-9a-fA-F]{6}) sang màu HTML
    text = text.replace(/&#([0-9a-fA-F]{6})/g, (_, hex) => `<span style="color:#${hex}">`);

    // Chuyển mã màu Minecraft (&[0-9a-f]) sang màu HTML
    text = text.replace(/&([0-9a-f])/g, (_, code) => `<span style="color:${convertMinecraftColor(code)}">`);

    // Đảm bảo các thẻ <span> đóng đúng
    return text + '</span>'.repeat((text.match(/<span/g) || []).length);
}

// 🏷 **Bảng màu Minecraft**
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
                    let previousItemStats = { ...base };

                    for (let i = 1; i <= scaleAmount; i++) {
                        const newItemKey = `${key}_Lv${i + 1}`;
                        newYamlData[newItemKey] = JSON.parse(JSON.stringify(yamlData[key]));

                        const newItem = newYamlData[newItemKey].base;

                        // 🌟 Cập nhật level item
                        newItem.name = updateItemName(newItem.name, i + 1);

                        // 🔥 Scale stats dựa theo item trước đó
                        Object.keys(previousItemStats).forEach(stat => {
                            if (typeof previousItemStats[stat] === "number") {
                                newItem[stat] = parseFloat((previousItemStats[stat] * scaleFactor).toFixed(2));
                            }
                        });

                        // 📌 Scale ability (nếu có)
                        if (newItem.ability) {
                            for (const abilityKey in newItem.ability) {
                                const ability = newItem.ability[abilityKey];
                                if (typeof ability === "object") {
                                    Object.keys(ability).forEach(attr => {
                                        if (typeof ability[attr] === "number") {
                                            ability[attr] = parseFloat((ability[attr] * scaleFactor).toFixed(2));
                                        }
                                    });
                                }
                            }
                        }

                        previousItemStats = { ...newItem };
                    }
                }
            }

            // ✅ **Xuất YAML mà không có dấu `' '` ở số**
            editor.edit(editBuilder => {
                const yamlString = dumpYamlWithoutQuotes(newYamlData);
                editBuilder.insert(new vscode.Position(editor.selection.end.line + 2, 0), yamlString);
            });

            vscode.window.showInformationMessage(`✅ Đã scale ${scaleAmount} items với chỉ số tăng ${percentInput}%!`);
        } catch (error) {
            vscode.window.showErrorMessage(`❌ Lỗi YAML: ${handleError(error)}`);
        }
    });

    // 🔄 **Hàm cập nhật Level**
    function updateItemName(name: string, newLevel: number): string {
        return name.replace(/(Lv\.\d+)?$/, ` &8[&eLv.${newLevel}&8]`);
    }

    // 📌 **Hàm xuất YAML đảm bảo không có dấu `' '` ở số**






export function deactivate() {}

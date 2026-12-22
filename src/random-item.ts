import { stringify } from 'yaml';

type Random = () => number;
type Range = readonly [min: number, max: number];

interface ItemType {
    material: string;
    label: string;
    stats: Record<string, Range>;
    enchants: readonly string[];
    abilities: readonly { type: string; mode: string; params: Record<string, Range> }[];
}

// Stat multiplier and number of enchantments for each tier.
const TIERS = {
    COMMON: { power: 1, enchants: 1 },
    RARE: { power: 1.5, enchants: 2 },
    EPIC: { power: 2, enchants: 3 },
    LEGENDARY: { power: 3, enchants: 4 },
};

const ARMOR_ENCHANTS = ['protection', 'fire_protection', 'projectile_protection', 'thorns', 'unbreaking', 'mending'];
const WEAPON_ENCHANTS = ['sharpness', 'knockback', 'fire_aspect', 'looting', 'unbreaking', 'mending'];
const SINGLE_LEVEL = new Set(['mending', 'infinity', 'flame']);

const TYPES: Record<string, ItemType> = {
    SWORD: {
        material: 'DIAMOND_SWORD',
        label: 'Sword',
        stats: { 'attack-damage': [5, 9], 'attack-speed': [1.4, 1.8], 'critical-strike-chance': [3, 8] },
        enchants: WEAPON_ENCHANTS,
        abilities: [{ type: 'CIRCULAR_SLASH', mode: 'RIGHT_CLICK', params: { damage: [4, 8], cooldown: [8, 15] } }],
    },
    AXE: {
        material: 'DIAMOND_AXE',
        label: 'Axe',
        stats: { 'attack-damage': [7, 12], 'attack-speed': [0.8, 1.1], 'critical-strike-power': [8, 15] },
        enchants: WEAPON_ENCHANTS,
        abilities: [{ type: 'HEAVY_CHARGE', mode: 'SHIFT_RIGHT_CLICK', params: { damage: [5, 10], cooldown: [12, 20] } }],
    },
    BOW: {
        material: 'BOW',
        label: 'Bow',
        stats: { 'attack-damage': [6, 10], 'arrow-velocity': [1, 1.5], 'projectile-damage': [4, 8] },
        enchants: ['power', 'punch', 'flame', 'infinity', 'unbreaking'],
        abilities: [{ type: 'FIREBOLT', mode: 'LEFT_CLICK', params: { damage: [4, 8], cooldown: [6, 12] } }],
    },
    STAFF: {
        material: 'BLAZE_ROD',
        label: 'Staff',
        stats: { 'magic-damage': [6, 12], 'attack-damage': [4, 7], 'mana-cost': [3, 6] },
        enchants: ['unbreaking', 'mending', 'fire_aspect', 'knockback'],
        abilities: [{ type: 'ICE_CRYSTAL', mode: 'RIGHT_CLICK', params: { damage: [6, 12], mana: [5, 10], cooldown: [6, 12] } }],
    },
    HELMET: {
        material: 'DIAMOND_HELMET',
        label: 'Helmet',
        stats: { armor: [2, 4], 'max-health': [2, 5], 'magic-damage-reduction': [2, 5] },
        enchants: [...ARMOR_ENCHANTS, 'respiration'],
        abilities: [],
    },
    CHESTPLATE: {
        material: 'DIAMOND_CHESTPLATE',
        label: 'Chestplate',
        stats: { armor: [6, 9], 'max-health': [3, 7], 'pve-damage-reduction': [2, 6] },
        enchants: ARMOR_ENCHANTS,
        abilities: [],
    },
    LEGGINGS: {
        material: 'DIAMOND_LEGGINGS',
        label: 'Leggings',
        stats: { armor: [5, 7], 'max-health': [2, 6], 'dodge-rating': [2, 5] },
        enchants: ARMOR_ENCHANTS,
        abilities: [],
    },
    BOOTS: {
        material: 'DIAMOND_BOOTS',
        label: 'Boots',
        stats: { armor: [2, 4], 'movement-speed': [0.005, 0.015], 'fall-damage-reduction': [5, 15] },
        enchants: [...ARMOR_ENCHANTS, 'feather_falling', 'depth_strider'],
        abilities: [{ type: 'LEAP', mode: 'SNEAK', params: { force: [1, 1.5], cooldown: [8, 15] } }],
    },
    SHIELD: {
        material: 'SHIELD',
        label: 'Shield',
        stats: { 'block-power': [15, 25], 'block-rating': [5, 10], 'knockback-resistance': [0.05, 0.15] },
        enchants: ['unbreaking', 'mending'],
        abilities: [],
    },
    CONSUMABLE: {
        material: 'APPLE',
        label: 'Ration',
        stats: { 'restore-health': [3, 6], 'restore-food': [3, 6], 'item-cooldown': [5, 10] },
        enchants: [],
        abilities: [],
    },
    MATERIAL: { material: 'AMETHYST_SHARD', label: 'Shard', stats: {}, enchants: [], abilities: [] },
    GEM_STONE: {
        material: 'EMERALD',
        label: 'Gem',
        stats: { 'attack-damage': [1, 3], 'success-rate': [25, 33] },
        enchants: [],
        abilities: [],
    },
};

// Lower is better, or the value is not a measure of strength.
const FIXED = new Set(['attack-speed', 'mana-cost', 'item-cooldown', 'cooldown', 'mana', 'force']);

const PREFIXES = ['Ancient', 'Worn', 'Cursed', 'Runed', 'Frozen', 'Gilded'];

export type Tier = keyof typeof TIERS;
export const TIER_NAMES = Object.keys(TIERS) as Tier[];
export const TYPE_NAMES = Object.keys(TYPES);

export function randomItem(type: string, tier: Tier, takenKeys: ReadonlySet<string>, random: Random = Math.random): string {
    const spec = TYPES[type];
    if (!spec) {
        throw new Error(`Unknown item type: ${type}`);
    }
    const { power, enchants } = TIERS[tier];
    const roll = ([min, max]: Range, scale = 1) => Number(((min + random() * (max - min)) * scale).toFixed(3));
    const rollAll = (ranges: Record<string, Range>) =>
        Object.fromEntries(Object.entries(ranges).map(([name, range]) => [name, roll(range, FIXED.has(name) ? 1 : power)]));

    const base: Record<string, unknown> = {
        material: spec.material,
        name: `&f${pick(PREFIXES, random)} ${spec.label}`,
        tier,
        ...rollAll(spec.stats),
    };
    if (spec.enchants.length > 0) {
        const chosen = shuffle(spec.enchants, random).slice(0, enchants);
        base.enchants = Object.fromEntries(
            chosen.map(name => [name, SINGLE_LEVEL.has(name) ? 1 : 1 + Math.floor(random() * 3)]),
        );
    }
    if (spec.abilities.length > 0) {
        base.ability = Object.fromEntries(
            spec.abilities.map(({ type, mode, params }, i) => [`ability${i + 1}`, { type, mode, ...rollAll(params) }]),
        );
    }

    let number = 1 + Math.floor(random() * 999);
    while (takenKeys.has(`${type}_${number}`)) {
        number++;
    }
    return stringify({ [`${type}_${number}`]: { base } }, { singleQuote: true });
}

function pick<T>(values: readonly T[], random: Random): T {
    return values[Math.floor(random() * values.length)]!;
}

function shuffle<T>(values: readonly T[], random: Random): T[] {
    return values
        .map(value => ({ value, order: random() }))
        .sort((a, b) => a.order - b.order)
        .map(({ value }) => value);
}

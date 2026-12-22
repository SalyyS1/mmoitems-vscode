import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ABILITIES } from '../src/data/abilities.ts';
import { ENCHANTMENTS } from '../src/data/enchantments.ts';
import { MATERIALS } from '../src/data/materials.ts';
import { STATS } from '../src/data/stats.ts';
import { TRIGGERS } from '../src/data/triggers.ts';
import { parseItems } from '../src/items.ts';
import { randomItem, TIER_NAMES, TYPE_NAMES } from '../src/random-item.ts';

test('random items only use names the plugin knows', () => {
    for (const type of TYPE_NAMES) {
        for (const tier of TIER_NAMES) {
            const [item] = parseItems(randomItem(type, tier, new Set()));
            const { material, enchants = {}, ability = {} } = item!.base as any;
            assert.ok(MATERIALS.includes(material), material);
            Object.keys(item!.base).forEach(key => assert.ok(STATS.includes(key), key));
            Object.keys(enchants).forEach(key => assert.ok(ENCHANTMENTS.includes(key), key));
            for (const { type: skill, mode, ...params } of Object.values<any>(ability)) {
                assert.ok(TRIGGERS.includes(mode), mode);
                Object.keys(params).forEach(key => assert.ok(ABILITIES[skill]?.includes(key), `${skill}.${key}`));
            }
        }
    }
});

test('does not reuse a taken key', () => {
    const [item] = parseItems(randomItem('SWORD', 'RARE', new Set(['SWORD_1', 'SWORD_2']), () => 0));
    assert.equal(item!.key, 'SWORD_3');
});

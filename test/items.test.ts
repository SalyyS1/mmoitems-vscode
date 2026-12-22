import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyEdits, itemAt, parseItems } from '../src/items.ts';
import { modifyStats, parseModifier } from '../src/modify-stats.ts';
import { scaleItem } from '../src/scale-item.ts';

const SOURCE = `# weapons
CUTLASS:
  base:
    material: IRON_SWORD # keep me
    name: '&fSharp Cutlass'
    custom-model-data: 1001
    attack-damage:
      base: 7.0
      spread: 0.04
    attack-speed: 1.6

OTHER:
  base:
    armor: 4
settings:
  value: 3
`;

test('finds items and their numeric stats', () => {
    const items = parseItems(SOURCE);
    assert.deepEqual(items.map(item => item.key), ['CUTLASS', 'OTHER']);
    assert.deepEqual(items[0]!.numbers.map(stat => [stat.name, stat.value]), [['attack-damage', 7], ['attack-speed', 1.6]]);
    assert.ok(SOURCE.slice(items[0]!.start, items[0]!.end).endsWith('attack-speed: 1.6'));
    assert.equal(itemAt(items, SOURCE.indexOf('armor'))?.key, 'OTHER');
});

test('reports invalid YAML', () => {
    assert.throws(() => parseItems('A:\n  base: [1, 2\n'));
    assert.deepEqual(parseItems(''), []);
});

test('parses modifiers', () => {
    const apply = (input: string, value: number) => parseModifier(input)?.(value);
    assert.equal(apply('+0.5', 10), 10.5);
    assert.equal(apply('+10%', 50), 55);
    assert.equal(apply('%10', 50), 55);
    assert.equal(apply('-5%', 100), 95);
    assert.equal(apply('* 1.5', 4), 6);
    assert.equal(apply('/2', 5), 2.5);
    for (const bad of ['', '10', '/0', '+', '+1abc', '+-1']) {
        assert.equal(parseModifier(bad), undefined, bad);
    }
});

test('only touches the numbers when modifying stats', () => {
    const [item] = parseItems(SOURCE);
    const result = applyEdits(SOURCE, modifyStats(item!.numbers, parseModifier('*2')!));
    assert.equal(result, SOURCE.replace('base: 7.0', 'base: 14').replace('attack-speed: 1.6', 'attack-speed: 3.2'));
});

test('scales an item with compounding growth', () => {
    const [item] = parseItems(SOURCE);
    const copies = scaleItem(SOURCE, item!, {
        growth: new Map([['attack-damage', 10]]),
        levels: 2,
        nameFormat: "%name% Lv.%lv% it's",
    });
    assert.deepEqual(copies.map(copy => copy.key), ['CUTLASS_LV2', 'CUTLASS_LV3']);
    assert.match(copies[1]!.text, /^CUTLASS_LV3:/);
    assert.match(copies[1]!.text, /# keep me/);

    const [scaled] = parseItems(copies[1]!.text);
    assert.equal(scaled!.base.name, "&fSharp Cutlass Lv.3 it's");
    assert.deepEqual(scaled!.numbers.map(stat => stat.value), [8.47, 1.6]);
});

test('continues from an existing level', () => {
    const text = 'BLADE_LV4:\n  base:\n    armor: 1\n';
    const [copy] = scaleItem(text, parseItems(text)[0]!, { growth: new Map(), levels: 1, nameFormat: '' });
    assert.equal(copy!.text, 'BLADE_LV5:\n  base:\n    armor: 1');
});

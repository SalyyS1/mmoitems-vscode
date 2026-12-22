import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyLines, parentPath, pathInItem } from '../src/yaml-context.ts';

const LINES = `SWORD:
  base:
    name: 'a: b'
    lore:
    - '&7Text: more'
    ability:
      ability1:
        type: FIREBOLT

        mo
    enchants:
`.split('\n');

test('finds the parents of an unfinished line', () => {
    assert.deepEqual(parentPath(LINES, 9, 8), ['SWORD', 'base', 'ability', 'ability1']);
    assert.deepEqual(parentPath(LINES, 11, 6), ['SWORD', 'base', 'enchants']);
    assert.deepEqual(parentPath(LINES, 0, 0), []);
});

test('lists keys with their parents', () => {
    const keys = [...keyLines(LINES)].filter(({ path }) => pathInItem(path)?.length === 0);
    assert.deepEqual(keys.map(({ key, line }) => [key, line]), [['name', 2], ['lore', 3], ['ability', 5], ['enchants', 10]]);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseItems } from '../src/items.ts';
import { renderMinecraftText } from '../src/minecraft-text.ts';
import { renderPreview } from '../src/preview-html.ts';

test('renders every supported hex notation the same way', () => {
    const expected = '<span style="color:#F1F69C">Hi</span>';
    for (const code of ['&x&F&1&F&6&9&C', '§x§F§1§F§6§9§C', '&#F1F69C', '<#F1F69C>', '<##F1F69C>', '<HEXF1F69C>', '[COLOR=#F1F69C]']) {
        assert.equal(renderMinecraftText(`${code}Hi`), expected, code);
    }
});

test('combines formats and clears them on a new colour', () => {
    assert.equal(
        renderMinecraftText('&c&lA&nB&aC&rD'),
        '<span style="color:#FF5555;font-weight:bold">A</span>' +
            '<span style="color:#FF5555;font-weight:bold;text-decoration:underline">B</span>' +
            '<span style="color:#55FF55">C</span>D',
    );
});

test('renders MiniMessage tags and gradients', () => {
    assert.equal(renderMinecraftText('<red><bold>A</bold>B</red>C'),
        '<span style="color:#FF5555;font-weight:bold">A</span><span style="color:#FF5555">B</span>C');
    assert.match(renderMinecraftText('<gradient:#084CFB:#ADF3FD>A</gradient>B'), /to right, #084CFB, #ADF3FD\).*>A<\/span>B$/);
});

test('escapes HTML from the file', () => {
    assert.equal(renderMinecraftText('<img src=x>'), '&lt;img src=x&gt;');
    const html = renderPreview(parseItems(`"<b>":\n  base:\n    material: "x');}<script>"\n    tier: <script>\n`));
    assert.ok(!html.includes('<script>') && !html.includes('<b>'));
});

test('previews stats, enchants, abilities and lore', () => {
    const html = renderPreview(parseItems(`A:
  base:
    material: CARROT_ON_A_STICK
    attack-damage: { base: 6, scale: 1.2 }
    enchants: { sharpness: 5 }
    element: { fire: { damage: 10 } }
    ability: { ability1: { type: GRAND_HEAL, mode: RIGHT_CLICK } }
    lore: ['&7Line']
`));
    for (const part of ['Invicon_Carrot_on_a_Stick.png', '6 (+1.2 per level)', 'Sharpness 5', 'Fire Damage', 'Grand Heal (Right Click)', '>Line<']) {
        assert.ok(html.includes(part), part);
    }
});

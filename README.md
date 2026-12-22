# MMOItems Config

A VS Code extension for editing [MMOItems](https://docs.phoenixdevt.fr/mmoitems/) item files. It completes stat names and values, previews items, and changes many stats at once.

Install it from the [Marketplace](https://marketplace.visualstudio.com/items?itemName=salyyy.mmoitems-config-helper), or run `ext install salyyy.mmoitems-config-helper` from Quick Open (`Ctrl+P`).

## Commands

Commands are in the Command Palette and in the right-click menu of YAML files.

| Command | Shortcut | What it does |
| --- | --- | --- |
| Preview Items | `Alt+P` | Shows the items in the file as tooltips. Updates while you type. |
| Create Higher Levels of Item | `Alt+S` | Copies the item under the cursor as `_LV2`, `_LV3` and so on, raising its stats each level. |
| Modify Stats | `Alt+B` | Applies `+10`, `-5%`, `*1.2` or `/2` to the selected stats. With no selection, it changes the whole item. |
| Insert Random Item | `Alt+R` | Adds a random item to the end of the file, as a starting point. |

Editing commands change only the numbers and names they need to. Comments and formatting stay as they were.

For stats written as `base`, `scale` and `spread`, only `base` changes.

## Completion

Suggestions depend on where you are inside an item's `base:` section:

- stat names
- values for `material`, `tier` and `dye-color`
- enchantments under `enchants`
- skills under `ability`, with their parameters and trigger

`dye-color` also gets a color picker, and stat names that MMOItems knows are highlighted.

The lists come from MMOItems 6.10.1, MythicLib 1.7.1 and Minecraft 1.21.11. Custom stats, tiers and skills from your server are not suggested.

## Preview limits

The preview is an approximation. It does not read your `lore-format.yml` or `stats.yml`, so the layout will differ from the game. Item icons are loaded from minecraft.wiki.

## Development

You need Node.js 22.18 or newer.

```sh
npm install
npm test
npm run check     # type-check
npm run build     # bundle to dist/
npm run package   # build the .vsix
```

## Support

Report bugs in [GitHub issues](https://github.com/SalyyS1/mmoitems-vscode/issues) or ask on [Discord](https://discord.gg/pbkAuDsAuj).

Donations: PayPal `1tranducnhan.2021@gmail.com`, MB Bank `010507150607`.

## License

[MIT](LICENSE)

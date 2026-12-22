# Changelog

## 1.2.0

- Completion now depends on the position inside an item, and no longer appears in unrelated YAML files.
- Replaced the stat, material, enchantment and skill lists with names taken from MMOItems 6.10.1, MythicLib 1.7.1 and Minecraft 1.21.11. The old lists had many entries that do not exist, such as `DIAMOND_ELYTRA`.
- Modify Stats and Create Higher Levels of Item keep comments and formatting.
- Modify Stats works on any selected lines, or on the item under the cursor. `+0.5` now adds 0.5 instead of 50%.
- Both commands support stats written as `base`, `scale` and `spread`.
- The preview updates while you type and shows enchantments, abilities and elements.
- Fixed color codes that broke when combined in the preview.
- Random items use valid materials, enchantments and skills.
- The extension no longer shows errors on startup when no file is open.

## 1.1.0 (2025-02-28)

- Added a color picker for `dye-color`.
- Added Modify Stats.
- Fixed material completion and extended the material list.
- Improved hex, gradient and format codes in the preview.

## 1.0.9 (2025-02-27)

- Added item comparison and batch stat editing.
- Added syntax highlighting.

## 1.0.8 (2025-02-27)

- New icon.

## 1.0.7 (2025-02-27)

- Translated the interface from Vietnamese to English.

## 1.0.6 (2025-02-27)

- Scaling asks for a percentage per stat and keeps the original item.
- Added hex colors and gradients to the preview.
- Enchantments and skills are only suggested in their own sections.

## 1.0.4 (2025-02-25)

- Reduced the package from 80 MB to about 2 MB.

## 1.0.2 (2025-02-25)

- Fixed extra quotes in generated YAML.
- Extended the enchantment and skill lists.

## 1.0.0 (2025-02-25)

- First release: completion, random items, preview and scaling.

# Character picker

## Editing flow

Open the studio on Head and Hair. Use three tabs to switch between Head, Outfit, and Accessories. Head contains hair, eyes, nose, mouth, ears, and skin tone. Outfit contains clothes, arms, and shoes. Accessories opens directly to its styles. Each tab remembers the last part visited in it.

Show the actual Meshy style as a thumbnail with a short name. A check mark and a border identify the selected style. Use only one palette at a time. Show hair color with hair, skin colors under Skin tone, and outfit color with outfit parts. Keep the figure visible while making choices on a tall phone. Shuffle and Reset still apply to the whole figure.

## Preview sheet

Render the thumbnails from the same assembled Meshy models and material palettes as the studio. Face thumbnails use closer camera angles so small parts are recognizable. The app loads a single WebP sprite sheet. To regenerate it after changing the models, start the Vite dev server and open `/scripts/picker-previews.html`. Save the downloaded sheet as `public/models/part-previews.webp`.

## Acceptance

- All 46 style choices can be selected, including the empty accessory slot.
- Skin, hair, and outfit colors are reachable from the relevant category.
- Switching tabs and languages preserves the figure and the last active part in each tab.
- Tab, arrow keys, and Enter can operate the editor. The mobile layout works at 320 px.
- Sharing, the Dify-branded PNG, and STL export use the selected figure.

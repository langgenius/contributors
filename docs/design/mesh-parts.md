# Meshy asset plan

Use the approved Meshy T2 Smart Topology model with 1,000 target faces, GLB output, and no texturing. The app supplies all colors. Five styles in each group use 225 credits at five credits per successful generation. The accessory slot at index 0 is intentionally empty and has no generation task.

| Part | Ordered styles |
| --- | --- |
| Hair | Side part, curls, quiff, bob, top knot |
| Eyes | Bean, round, half-closed, smiling, raised brow |
| Nose | Button, rounded, long, low bridge, pointed |
| Mouth | Grin, big smile, surprised, smirk, laugh |
| Ears | Classic, round, tall, wide, studs |
| Body | T-shirt, hoodie, jacket, striped tee, overalls |
| Arms | Relaxed, wide stance, hands forward, half raised, swept back |
| Feet | Sneakers, boots, skate shoes, slip-ons, clogs |
| Accessories | Glasses, headband, bow, headphones, satchel |

Generate isolated components in a rounded vinyl toy style. A prompt should describe the indicated shape as a single detachable part with a smooth back, without a base or the surrounding figure. Generate one side of paired parts. The studio mirrors placements for pairs. Use both lenses and a bridge for glasses. Keep arms and hands consistent with the figure's sleeve and wrist anchors.

Preview the first task in the editor before launching the rest. The first pilot request timed out. After reconnecting through the official Meshy CLI, history showed an empty task list. The verified pilot and 44 remaining previews completed for 225 credits total.

Place reviewed files in `public/models/` and record them in `meshy-parts.json`. Entries contain `part`, `index`, and `file`. Optional `rotation` is an XYZ Euler rotation in radians. The file must be named `<part>-<index>.glb`. The first hair slot is `{"part":"hair","index":0,"file":"hair-0.glb"}`. Use `shoes` for feet and `extras` for accessories. The generated accessory slots use indices 1 through 5. All other groups use 0 through 4.

Check front and side views, overlap with the attachment point, recognizable silhouettes, and a printable export for combined parts. Small backing shapes close visible seams at the scalp, sleeves, and shoes. The source mesh supplies the selected style. Only approved geometry belongs in the manifest. Credit the source under the terms of the account that generated it.

## Recovery and asset review

Use `npm run meshy -- plan` to inspect the 45 prompts. With `MESHY_API_KEY` set for the same workspace as the original pilot, use `npm run meshy -- status` to reconcile the approved jobs with Meshy's history. The tool also recognizes the pilot's original prompt. An account with different task history cannot establish whether the pilot was charged. For browser-based sign-in, use the official Meshy CLI with the original account and set `MESHY_USE_CLI=1` on the same commands. The CLI keeps the credential in its local sign-in profile. If the workstation can reach Meshy assets only through its configured proxy, also set `NODE_USE_ENV_PROXY=1`.

After reconciliation, `npm run meshy -- submit hair-0` starts only a missing pilot. Review the front and side views of the downloaded model before starting the full pack. Use `npm run meshy -- download hair-0` to stage a successful result and `npm run meshy -- approve hair-0` to install it. An optional rotation takes three numeric arguments in radians. Once the pilot is installed, `npm run meshy -- submit all` submits missing slots. Use `npm run meshy -- download all` to stage successful slots from one task listing. Keep approval separate so the app ships only the geometry that passed visual review.

Submit only one model per slot. Keep ambiguous submissions reserved locally and reconcile them through task history before attempting a replacement. The local workbench holds task IDs and unreviewed downloads. A checksum receipt binds each approved file to the downloaded Meshy result. The API key and signed download URLs stay out of repository files and command output.

Fit untextured, self-contained GLBs to the existing attachment points. For the eyes, ears, arms, and feet, position the source as the positive-X side and use a reflected mesh on the negative-X side. Both faces must render with outward normals, including in the instanced plaza and print export.

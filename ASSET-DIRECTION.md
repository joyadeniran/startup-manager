# Vector art direction — 2D edition

## Rendering contract

Every character and venue is constructed from paths and geometric shapes. Portraits are inline SVG; environments and animated people use the Canvas 2D drawing API. A Canvas is rasterized by the browser for display, but its source artwork is vector geometry, not a painted background or a bitmap sprite. No PNG, JPEG, WebP, sprite atlas, SVG `<image>` or `drawImage` is needed to render the game.

The previous image-generated cast, staff sheet, headquarters and boardroom have been removed from the current source. The Git history records earlier releases.

## Character design

The cast consists of twelve adult fictional characters. Identity indices remain stable so saved founders and employees keep the same character choice. Shared drawing geometry keeps the face, hair, outfit and accessories consistent between profile portraits and figures in the room.

| Index | Visual identity |
| --- | --- |
| 0 | Dark-skinned man, emerald jacket, ivory shirt |
| 1 | Woman, taupe jacket, cream blouse |
| 2 | Dark-skinned man, glasses, navy tailoring |
| 3 | Man, grey jacket and open collar |
| 4 | Woman, braids, glasses and burgundy clothing |
| 5 | Silver-haired man, blue suit |
| 6 | Man, mustard polo |
| 7 | Dark-skinned woman, natural curls and emerald jacket |
| 8 | Woman, glasses and plum tailoring; Mira's identity |
| 9 | Man, glasses and slate-blue tailoring |
| 10 | Woman, lavender jacket and silk blouse |
| 11 | Man, camel jacket and dark shirt |

The direction is clean, detailed 2D game illustration: warm skin palettes, clear silhouettes, curved facial contours, simple flat shadows, readable eyes and mouths, individual hair shapes, clothing seams and small accessories. Features should remain legible at portrait sizes while larger views reveal additional detail.

## Environments

The headquarters uses isometric architecture with drawn floor surfaces, desks, monitors, chairs, shelving, plants, windows and department zones. People are positioned in the same room coordinates and drawn in a deliberate depth order.

The boardroom places the founder, counterparty, advisor and commercial lead around a drawn table. Furniture occludes lower bodies. Gestures and facial motion reflect the active conversation. Interface dialogue remains readable without obscuring the characters' faces.

## Source ownership and API

`dist/characters.js` defines the cast, `portrait(index, size)`, `characterDetails(index)` and `drawCharacter(ctx, index, options)`. The Canvas character function uses a feet anchor and a requested full-body height; pose, time, speaking state and motion preference control its articulation.

`dist/scenes.js` exports `mountCampus(canvas, options)` and `mountBoardroom(canvas, options)`, each returning lifecycle controls including `update`, `destroy` and `setFocus`. It re-exports the portrait and identity helpers for the existing application interface.

Room rendering respects the canvas size and device pixel ratio. Reduced motion produces a still composition; scene disposal releases event listeners, resize observation and animation work. No image decoding or remote artwork requests are involved.

## Extending the artwork

Add new details as SVG or Canvas paths. Keep skin, hair, garments and accessories attached to the cast definition so the same person remains recognizable throughout the game. Preserve existing indices when adding characters. Keep required game controls in accessible HTML and provide textual labels for visual content.

## Release verification

The 2D release passed the existing 12 simulation regression groups and 12 integration groups. A separate in-memory renderer check covered 36 portraits, 192 character draws and eight scene mounts across desktop/mobile dimensions and motion settings. It checked finite geometry, unique SVG IDs, balanced drawing state, keyboard room selection, pixel-density limits, reduced motion, hidden-tab suspension and cleanup.

Browser review covered all twelve portraits, full-body poses, founder selection, shared identities in gameplay, a negotiation with founder-to-counterparty dialogue, campus focus and department navigation. The mobile boardroom and campus fit a 390px frame without horizontal overflow. Mobile dialogue is below the room, keeping faces visible. No application console errors were observed.

The final runtime source contains no bitmap character or environment references. Earlier generated image assets and their preload links are absent from the release.

# Startup Manager 2027 — art direction

## Delivery

The second visual pass replaces abstract geometric people and office props with locally bundled, detailed 2D illustrations. The cast consists of fictional adult characters with individual facial structure, natural hair, fabric detail, believable hands, and contemporary business clothing. Warm sunlight, emerald textiles, oak, brass, charcoal, glass, and Lagos city references connect the two environments.

All four images were created for this project with the built-in OpenAI image-generation tool on 9 December 2026. They are generated illustrations, not photographs of real individuals. No remote image service, API key, photo repository, or external asset fetch is needed at runtime.

| File | Dimensions | Format | Bytes | Role |
| --- | --- | --- | ---: | --- |
| `dist/assets/cast.png` | 1448 × 1086 | PNG, RGBA | 1,964,702 | Twelve transparent character sprites |
| `dist/assets/hq.png` | 1536 × 1024 | PNG, RGB | 2,651,771 | Empty cutaway headquarters |
| `dist/assets/boardroom.png` | 1586 × 992 | PNG, RGB | 2,629,966 | Empty boardroom with foreground table |
| `dist/assets/staff.png` | 1024 × 1536 | PNG, RGBA | 2,057,805 | Matching twelve full-body standing characters |

These are the original generated PNGs, copied unchanged into the application. The character atlas has genuine alpha transparency (659,860 fully transparent pixels); it does not contain a baked checkerboard. Do not flatten it onto a background or apply a chroma-key pass.

## Character atlas

The sheet is exactly four columns by three rows. Every logical cell is **362 × 362 pixels**. Indices are zero-based and run left to right, then top to bottom.

```js
const cell = 362;
const sx = (index % 4) * cell;
const sy = Math.floor(index / 4) * cell;
context.drawImage(cast, sx, sy, cell, cell, x, y, width, height);
```

The characters are waist-up, upright, and generally three-quarter/front facing, with contained hands near the bottom of each cell. Heads begin around cell y=2–10. Most eyes are around y=65–100. The baseline is near cell y=356–362. Keep source aspect ratio square. For small face portraits, a useful initial source crop is cell-relative **x=82, y=0, width=206, height=206**; wider hair can use a 224-pixel square centered on the cell. Crop the bitmap at render time rather than duplicating individual portrait files.

| Index | Column / row | Character treatment | Visible alpha bounds within cell, threshold > 32 |
| ---: | --- | --- | --- |
| 0 | 0 / 0 | Young Nigerian man, emerald blazer, ivory shirt | (27, 7)–(341, 356) |
| 1 | 1 / 0 | Nigerian woman, dark bob, brown jacket, cream blouse | (31, 8)–(332, 356) |
| 2 | 2 / 0 | Black man, short afro, round glasses, navy blazer | (21, 5)–(343, 356) |
| 3 | 3 / 0 | White man, side-parted brown hair, grey-green jacket | (33, 5)–(349, 356) |
| 4 | 0 / 1 | Black woman, braids, glasses, burgundy knit | (18, 4)–(343, 362) |
| 5 | 1 / 1 | Older white man, salt-and-pepper hair, navy blazer | (11, 3)–(362, 361) |
| 6 | 2 / 1 | Nigerian man, trimmed beard, mustard knit polo | (0, 4)–(346, 362) |
| 7 | 3 / 1 | Kenyan woman, natural coils, forest-green jacket | (31, 2)–(338, 362) |
| 8 | 0 / 2 | African woman, curls, glasses, plum suit | (24, 7)–(346, 362) |
| 9 | 1 / 2 | Indian man, glasses, slate-blue jacket | (18, 5)–(353, 362) |
| 10 | 2 / 2 | East Asian woman, short hair, lavender jacket | (23, 10)–(337, 362) |
| 11 | 3 / 2 | Middle Eastern man, wavy hair, beard, tan jacket | (19, 6)–(353, 362) |

Cell 5's right sleeve reaches the grid boundary. For full-body atlas cropping, a small horizontal source inset can remove a couple of stray edge pixels in neighboring cell 6. Face crops are unaffected. Preserve antialiased alpha at the outer contours.

## Headquarters composition

The office artwork uses a high cutaway view with the front wall and roof removed. It includes detailed furniture and fixtures rather than flat symbol props: upholstered chairs, desks, monitors, cable details, glass partitions, pinboards, espresso equipment, books, plants, shelving, server racks, storage, a terrace, a bicycle, and city context. There are no people in the environment image; the scene can animate staff independently.

Coordinates below are normalized to the image dimensions and are approximate interactive room bounds, not collision geometry.

| Area | X interval | Y interval |
| --- | --- | --- |
| Boardroom | 0.15–0.42 | 0.10–0.41 |
| Engineering workstations | 0.51–0.80 | 0.11–0.40 |
| Sales and operations | 0.56–0.88 | 0.44–0.68 |
| Lounge and cafe | 0.07–0.43 | 0.42–0.76 |
| Server and storage room | 0.82–0.95 | 0.14–0.38 |
| Terrace | 0.03–0.96 | 0.70–0.85 |

The building base is at y≈0.865. Dark evergreen background continues below it. The central aisle near x≈0.47 links the rear rooms with the terrace. Render the image with a contain transform, and apply the same transform to interactive room coordinates and character overlays.

## Boardroom composition and occlusion

The boardroom has two empty upholstered chairs, warm brass lighting, a planted emerald feature wall, floor-to-ceiling windows, a Lagos-inspired skyline and lagoon, and a long oak conference table with notebook, pen, glasses, carafe, microphone, and laptop.

The actual chair centers are approximately:

- Left seat: **x=535 / 1586 = 0.337**
- Right seat: **x=1100 / 1586 = 0.694**

The table provides a natural foreground layer:

- Distant tabletop edge: **y=660 / 992 = 0.6653**
- Front of tabletop: approximately **y=835 / 992 = 0.842**
- Bottom of front wooden edge: approximately **y=895 / 992 = 0.902**

To seat a character, first draw the full room, then draw a transparent character sprite centered on the seat, then redraw the original room region from source y=660 downward over the character. This preserves every tabletop prop while hiding the lower torso naturally. Head tops around y=0.27–0.31 of the room and an overall sprite height around 0.43–0.49 of room height provide a starting scale; tune with the actual canvas aspect ratio. Keep overlay positioning anchored to the contained image rectangle, not the raw canvas rectangle.

## Generation record

Mode: **built-in image generation**, three distinct new-image calls, no input reference photographs. The cast requested transparent output; both environments requested opaque output. Generated dimensions are reported above; the tool selected the final raster sizes.

### Cast prompt

```text
Use case: stylized-concept.
Asset type: production 2D character sprite atlas for Startup Manager 2027, not a mockup.
Create a beautifully hand-painted, semi-realistic cast of exactly TWELVE fictional adult business professionals on a genuinely TRANSPARENT background. All twelve must be laid out as a precise 4-column by 3-row regular grid. No visible grid lines. Each equal cell contains one complete waist-up figure, from the full top of the head to below the natural waist. Comfortable transparent gutters between figures; no overlapping silhouettes and no cropped heads, elbows, hands or hair. Keep head placement and human scale consistent between cells. The atlas should be a large high-resolution 4:3 landscape image, ideally 2048 by 1536 or larger, and support crisp portrait crops.
Style: sophisticated contemporary 2D narrative game illustration, realistic adult proportions, believable facial structure, subtle skin texture, individual noses and eyes, naturally rendered hair, carefully painted fabric folds and hands. Soft cinematic daylight, refined painterly edges, clean transparent silhouettes. These must feel like real people, not emoji faces, mannequins, flat vectors, cartoons, chibi, low-poly figures, or 3D renders. Restrained emerald, navy, cream, rust, plum and warm neutral clothing. All figures sit or stand upright in a relaxed front-facing three-quarter pose suitable for a business conversation; hands rest naturally together near the waist and remain entirely within the figure's cell. Expressions attentive and nuanced, not exaggerated. Each figure has visibly different features.
Character order, reading left to right, top to bottom:
1. Nigerian man about 30, deep brown skin, close natural haircut, emerald blazer, ivory crew-neck shirt.
2. Nigerian woman about 34, medium brown skin, elegant dark bob, warm cream blouse and muted brown tailored jacket.
3. Black man about 42, deep complexion, short textured afro, thin round glasses, navy blazer over light blue shirt.
4. White man about 38, warm fair complexion, brown side-parted hair, soft stubble, grey-green tailored jacket.
5. Black woman about 36, dark brown complexion, long neat braids, understated glasses, burgundy knit top.
6. White man about 55, salt-and-pepper hair, mature lined face, navy business jacket, pale open-neck shirt.
7. Nigerian man about 31, warm brown skin, neat fade haircut, trimmed beard, mustard knit polo.
8. Kenyan woman about 29, deep complexion, beautiful natural coiled hair, forest-green jacket, ivory blouse.
9. African woman about 40, medium brown skin, shoulder-length loose curls, round glasses, charcoal-plum tailored outfit; intelligent warm advisor presence.
10. Indian man about 46, salt-and-pepper dark hair, rectangular glasses, slate-blue jacket, calm expression.
11. East Asian woman about 33, short black hair tucked behind ears, lavender-grey jacket, pearl blouse.
12. Middle Eastern man about 40, dark wavy hair and neatly trimmed beard, tan jacket with charcoal shirt.
No text, lettering, labels, logos, watermarks, frames, circles, scenery, floor shadows, colored backplates or checkerboard background. Preserve real transparency around every character.
```

### Headquarters prompt

```text
Use case: stylized-concept.
Asset type: finished 2D environment illustration for a premium business management simulation.
Paint a richly detailed orthographic isometric cutaway headquarters of a promising startup in Lagos, Nigeria. A single coherent open office floor, both roof and front walls removed so every room can be seen. Entire building and small terrace fully contained within a wide landscape frame, about 3:2 aspect ratio. Architectural storytelling and material detail, sophisticated hand-painted semi-realism with clean readable silhouettes, inspired by premium narrative strategy game backgrounds. NOT low-poly, not voxel, not toy blocks, not flat vectors and not a screenshot.
Composition: glass-walled boardroom in upper-left with long oak meeting table, six upholstered chairs and wall display; product and engineering studio upper-right with clusters of desks, individual ergonomic chairs, monitors, laptops, cables, headphones, desk lamps and personal small objects; a sales/work area lower-right with warm wood tables, a pinboard and shelves; a cozy staff lounge and cafe lower-left with deep emerald sofa, upholstered armchairs, textured rug, coffee table, espresso station, mugs and books; compact server/storage room at the far right with realistic dark equipment racks and indicator lights. A central walking aisle physically connects all departments. Short leafy terrace along the front perimeter, planters, native tropical greenery, one bicycle and simple outdoor seating.
Materials and lighting: honey oak, polished concrete, glass with delicate reflections, matte charcoal metal, brass detail, textured forest-green upholstery. Warm late-afternoon West African sunlight from the upper-left, gentle atmospheric shading and natural contact shadows. Tiny Lagos city details beyond the terrace suggest the place without dominating. Plenty of carefully drawn believable objects, signs of work in progress, but organized and readable when reduced.
The building sits against a very dark evergreen (#111b18) ground/background that blends with a charcoal-emerald game interface. Use the full frame effectively while leaving a clean margin around the building. No people whatsoever (the game overlays animated staff). No text, numbers, labels, UI, border, logo or watermark. No fake isometric angle: maintain consistent architectural perspective.
```

### Boardroom prompt

```text
Use case: stylized-concept.
Asset type: final 2D boardroom environment for an interactive negotiation game, designed for layered character sprites.
Paint an empty, beautifully detailed contemporary Lagos startup boardroom, front-facing at seated eye level, in a wide landscape composition about 16:10. Sophisticated hand-painted semi-realistic 2D narrative-game art, realistic architecture and materials, warm subtle cinematic daylight, not a 3D render, not flat vectors, not cartoon shapes. This belongs to the same premium charcoal-and-emerald startup game as an isometric headquarters.
Composition and layering are critical: a broad horizontal honey-oak conference table spans the lower third of the frame, from about x12% to x88%. Its distant edge begins around y67%, tabletop extends to y85%, front edge and shadow occupy the very bottom. The two principal characters will be composited at x30% and x70%, with their heads near y37% and torsos down to y75%, so leave those areas open and visually quiet with two empty charcoal upholstered executive chairs behind the table. Leave generous uncluttered space in the middle and above the table. Do NOT put a chair directly in front of the table.
Background: large floor-to-ceiling windows across center and right, understated hazy Lagos skyline, warm afternoon light and a hint of lagoon blue, slim dark window mullions; on the left a deep green acoustic wall with tasteful abstract art and a small bookcase; two elegant pendant lights; tall tropical plants at far sides; subtle glass reflections, wall texture, detailed carpet. On table: closed notebook and pen near left, a slim open laptop low at the far right, water carafe and two clear glasses, discreet coasters and a small conference microphone in the center. Keep these props in the lower table area so character faces remain unobstructed.
Warm oak, deep emerald, muted stone and dark brass palette. The scene should feel inhabited and materially real even though it is empty of people. No people or human reflections. No typography, logos, captions, watermarks, UI, frames or infographic elements. Render high quality with painterly texture and detailed yet restrained surroundings.
```

## Verification

- Visually inspected all four original images.
- Confirmed twelve separate characters in the intended four-by-three arrangement.
- Confirmed the cast is RGBA with transparent pixels.
- Confirmed environments are empty of people and contain no interface overlays or typography.
- Measured dimensions and atlas alpha bounds from the final project files.
- Copied the generated originals into the Git-backed application asset directory.

## Full-body staff atlas

A fourth asset, `dist/assets/staff.png`, extends the same twelve cast identities into complete standing figures. It was generated using `cast.png` as an image reference. It provides natural legs, coordinated trousers, and visible shoes, so the headquarters renderer can use illustrated people from head to foot.

- Dimensions: **1024 × 1536**, RGBA PNG, **2,057,805 bytes**.
- Grid: **four columns × three rows**; each source cell is **256 × 512**.
- Ordering: exactly the same row-major identities as `cast.png`.
- Alpha: 898,075 pixels are fully transparent. Source RGB values remain beneath transparent areas; consumers must honor the PNG alpha channel. The preview display may show those hidden RGB values, but the application should composite using alpha.
- No image pixels were edited after generation. The PNG is copied unchanged from the original output.
- Measurements are also available as `dist/assets/staff-metadata.json`.

### Foot anchors

The following coordinates are relative to each 256 × 512 source cell. Bounds use alpha greater than 32; the bounding-box right and bottom coordinates are exclusive. The lowest foot coordinate is the final included pixel row.

| Index | Bounds (left, top, right, bottom) | Lowest foot y |
| ---: | --- | ---: |
| 0 | (57, 13, 228, 512) | 511 |
| 1 | (44, 15, 211, 510) | 509 |
| 2 | (30, 13, 208, 511) | 510 |
| 3 | (25, 12, 202, 511) | 510 |
| 4 | (47, 11, 219, 508) | 507 |
| 5 | (37, 10, 224, 506) | 505 |
| 6 | (37, 9, 207, 508) | 507 |
| 7 | (31, 8, 201, 509) | 508 |
| 8 | (49, 11, 216, 508) | 507 |
| 9 | (32, 9, 216, 509) | 508 |
| 10 | (36, 12, 205, 508) | 507 |
| 11 | (21, 10, 203, 509) | 508 |

When rendering a complete cell at height `h`, anchor its shoes to a floor point using `y = floorY - lowestFootY * (h / 512)`. Keep the image's 1:2 cell aspect ratio. The horizontal center can use the midpoint of the measured alpha bounds. Do not draw synthetic legs beneath the full-body atlas. The original waist-up `cast.png` remains useful for higher-resolution portraits and boardroom conversations.

### Full-body staff generation prompt

Mode: built-in reference-image generation, `referenced_image_paths` set to the original `dist/assets/cast.png`, transparent output requested.

```text
Use case: stylized-concept. Asset type: production 2D game full-body character sprite atlas for Startup Manager 2027.

EDIT / EXTENSION FROM THE PROVIDED REFERENCE: the reference image contains exactly twelve waist-up adult fictional office professionals, arranged four columns by three rows. Preserve the SAME TWELVE PEOPLE, identities, face shapes, skin tones, ages, hairstyles, glasses, clothing colors, and relative row-major ordering. Create a NEW FULL-BODY version of all twelve people with COMPLETE LEGS AND SHOES. Do not merely repeat the waist-up image. Extend each character into a believable natural human body, wearing coherent business-casual lower-body clothing. Preserve realistic anatomy and detailed hands.

Canvas composition: portrait overall aspect ratio exactly 2:3, ideally 1536 wide by 2304 high or 1024 by1536. EXACTLY FOUR COLUMNS and THREE ROWS, twelve equal tall cells. Each individual cell is half as wide as it is tall (1:2 width:height). Each person stands head-to-toe entirely INSIDE their own cell, with clear transparent padding above the head and below both shoes and at left/right. All heads, shoulders, arms, hands, legs, and shoes must be complete and uncropped. Every character must have two full legs and two visible shoes, no hidden missing feet. Leave transparent gutters between all figures, without overlapping neighboring cells. Consistent adult human scale across figures with natural 7-to-7.5-head-tall proportions. Each body occupies roughly 84% of cell height and at most 80% cell width. Small variations in natural height are fine.

Style: match reference's premium mature hand-painted semi-realistic 2D game illustration, believable skin texture, individual facial anatomy, carefully painted natural hands, fabric texture, and soft directional daylight. Figures should feel like real adult professionals, not toys, dolls, emoji, flat vector symbols, exaggerated cartoons, chibi, low-poly, or plastic 3D. Keep the same coherent emerald, cream, navy, burgundy, plum, mustard, tan palette. Smooth high-quality antialiased alpha edges.

Pose: calm neutral standing office postures, upright slight three-quarter front views. Arms naturally at sides or gently clasped at waist, easy contained silhouettes. Both feet clearly visible and grounded at the same cell baseline. No seated or walking poses, no crossed or merged legs, no props or bags.

Row-major order MUST match the reference:
ROW 1:
1. Young Nigerian man with deep brown skin, close natural haircut, emerald blazer over ivory crewneck. Add tailored dark charcoal trousers and polished brown loafers.
2. Nigerian woman with medium brown skin and dark bob, brown jacket over cream blouse. Add matching tailored brown ankle trousers and tasteful cream closed-toe flats.
3. Black man with deep skin, short afro and round glasses, navy blazer over light blue shirt. Add navy trousers and dark brown derby shoes.
4. White man with fair warm skin, side-parted brown hair and stubble, grey-green jacket over light shirt. Add charcoal trousers and brown loafers.
ROW 2:
5. Black woman with dark brown skin, long neat braids and glasses, burgundy knit top. Add dark burgundy straight-leg tailored trousers and low black shoes.
6. Older white man with salt-and-pepper hair and lined face, navy blazer over pale open-neck shirt. Add light grey trousers and polished dark brown shoes.
7. Nigerian man with warm brown skin, fade haircut and trimmed beard, mustard knit polo. Add dark olive chinos and clean understated white sneakers.
8. Kenyan woman with deep skin and natural coils, forest-green jacket over ivory blouse. Add dark green tailored trousers and tasteful dark closed-toe flats.
ROW 3:
9. African woman with medium brown skin, shoulder curls and round glasses, charcoal-plum advisor suit. Add matching plum straight trousers and low black heels.
10. Indian man with salt-and-pepper dark hair and rectangular glasses, slate-blue jacket over pale blue shirt. Add navy trousers and dark brown shoes.
11. East Asian woman with short black hair tucked behind ears, lavender-grey jacket over pearl blouse. Add lavender-grey tailored trousers and grey closed-toe flats.
12. Middle Eastern man with dark wavy hair and beard, tan jacket over charcoal shirt. Add dark charcoal trousers and brown loafers.

Background MUST BE GENUINELY TRANSPARENT everywhere outside people, including between legs and between arms/torso. No opaque fill, no white/black/checkerboard background, no ground plane, no contact shadows, no scene, no borders, no text, no labels, no UI, no frames, no watermark. NO cropped torsos or cut-off feet. Every person must be FULL BODY head-to-foot.
```



# ArchiMind - AI Building Designer

## Run
Unzip, then double-click `index.html`. No install, server, internet or API key needed.

## Features
| Feature | How to use it |
|---|---|
| Floor-plan concepts | Type "3 bhk, 2 bath, study, 14x11" and press Design it, or use the generator. "Next concept" cycles 8 variations. Feet work too: "40x30 ft". |
| 2D / 3D views | Switch above the drawing. In 3D: drag to rotate, scroll or pinch to zoom, right-drag to pan. |
| Room customization | Select a room to rename, retype, resize, recolour or delete it. Drag to move; drag the blue square to resize. |
| Furniture placement | Select a room, pick an item. Drag it, press R to rotate, Del to remove. |
| Space analysis | Areas, furnished %, corridor share, layout score and design warnings. |

Plans autosave in the browser. Save/Open moves them as `.json` files.

## How the "AI" works
It is a rule-based design engine: a keyword parser reads your sentence, a layout algorithm
arranges rooms around a corridor, and a placement search puts furniture where it does not
collide or block doors. No machine-learning model is used.
To add one later, have a language model turn free text into the options object accepted by
`AM.generate()` in `js/core.js`, through your own backend so the API key stays private.

## Files
- `js/core.js` - generator, doors/windows, furniture, analysis
- `js/view2d.js` - 2D editor
- `js/view3d.js` - 3D view
- `js/app.js` - interface, undo, save/load
- `js/vendor/` - three.js r149 (MIT licence included)
- `tests/test.js` - run with `node tests/test.js`

## Limits
Rectangular rooms, one floor. Concept design only: it does not check building codes or structure.

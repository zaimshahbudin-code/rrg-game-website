# Custom Blender `.glb` Models for RRG Pulau Idaman 3D Tabletop

Drop Blender `.glb` exports into this folder (`public/assets/rrgs/models/`) and add their slot names to `ENABLED_BLENDER_MODELS` in `src/rrg3d/modelLoader.js` to automatically swap them onto the 3D board!

## Blender Export Checklist
- **Format:** glTF Binary (`.glb`)
- **Compression:** Draco Mesh Compression ON (keeps web loads fast)
- **Axis:** `+Y Up` (Blender glTF default)
- **Scale:** `1 grid square = 1.0 meter` (auto-normalized by `targetSize` in `modelLoader.js`)
- **Origin:** Bottom-center of object (auto-seated at `y = 0` on load)
- **Recommended Triangle Budgets:**
  - Hero landmarks (`bukit-kristal.glb`, `waterfall.glb`, `lighthouse.glb`, `barn.glb`): 3,000–12,000 tris
  - Buildings (`police.glb`, `clinic.glb`, `fire-station.glb`, `bridge.glb`): 1,500–5,000 tris
  - Boats & tokens: 500–2,000 tris

## Supported Slot Filenames
| Slot Key | Filename | Board Coordinates `(x, y)` |
| --- | --- | --- |
| `bukit-kristal` | `bukit-kristal.glb` | `(0, 0.32)` |
| `waterfall` | `waterfall.glb` | `(-5.8, -6.2)` |
| `barn` | `barn.glb` | `(-4.9, 7.5)` |
| `lighthouse` | `lighthouse.glb` | `(14.0, 9.2)` |
| `police` | `police.glb` | `(4.7, 1.5)` |
| `clinic` | `clinic.glb` | `(9.3, -3.4)` |
| `fire-station` | `fire-station.glb` | `(-2.2, -10.2)` |
| `bridge` | `bridge.glb` | `(7.5, 11.1)` |
| `yacht` | `yacht.glb` | `(-12.5, 11.2)` |
| `trawler` | `trawler.glb` | `(7.6, 14.0)` |

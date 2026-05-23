# LogoDraw

LogoDraw is a programmable image-to-drawing prototype. It converts an uploaded raster image into a deterministic LogoDraw instruction bundle and replays that bundle stroke-by-stroke on a Canvas renderer.

## Current implementation

- Browser-side upload and processing.
- Grayscale preprocessing.
- Sobel edge detection.
- Edge-path tracing.
- Free-flow portrait mode focused on contour strokes instead of diagonal hatch filling.
- Douglas-Peucker path simplification.
- Nearest-neighbor traversal optimization.
- Custom `.ldraw` JSON instruction bundle.
- Canvas2D playback VM.
- Timeline seek, speed control, restart, SVG export, and `.ldraw` export.
- Modular processing, VM, renderer, exporter, service, and utility layers.
- Local async job-service stub that mirrors the intended backend processing contract.

## Run locally

From this directory:

```powershell
npm run start
```

If PowerShell blocks `npm`, use `node server.mjs` directly.

Then open:

```text
http://localhost:5173
```

## Architecture direction

This prototype keeps the same boundary the production system should keep:

```text
raster image -> vector/path pipeline -> .ldraw instruction stream -> renderer/exporter
```

The next production step is moving preprocessing/vectorization/optimization into async workers while preserving `.ldraw` as the frontend/rendering contract.

## Source layout

```text
src/app.js                       UI composition and browser event wiring
src/services/localJobService.js  Local async job orchestration stub
src/pipeline/                    Image processing, vectorization, simplification, optimization
src/vm/                          Instruction compiler and playback VM
src/renderers/                   Canvas renderer implementation
src/exporters/                   SVG export from .ldraw bundles
src/utils/                       Browser and geometry helpers
docs/api-contract.md             Future backend API and worker contract
```

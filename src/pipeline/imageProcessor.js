import { compileInstructions } from "../vm/compiler.js";
import { loadImage } from "../utils/image.js";
import { nextPaint } from "../utils/scheduler.js";
import { preprocessImage } from "./preprocess.js";
import { detectEdges, traceConnectedEdgePaths } from "./vectorize.js";
import { simplifyPath, simplificationTolerance } from "./simplify.js";
import { optimizeTraversal } from "./optimize.js";

export async function processImage(file, settings, hooks = {}) {
  hooks.onStage?.("preprocess");
  hooks.onProgress?.("Preprocessing image into a normalized raster.");
  const image = await loadImage(file);
  await nextPaint();
  const normalized = preprocessImage(image);

  hooks.onStage?.("vectorize");
  hooks.onProgress?.("Extracting free-flow edge paths from the normalized raster.");
  await nextPaint();

  const edgeMap = detectEdges(normalized, settings.detail, settings.style);
  let traced = traceConnectedEdgePaths(edgeMap, normalized.width, normalized.height);
  let drawablePaths = simplifyDrawablePaths(traced, settings.detail);

  if (drawablePaths.length < 12) {
    const rescueMap = detectEdges(normalized, Math.min(72, settings.detail + 18), "lineart");
    traced = traceConnectedEdgePaths(rescueMap, normalized.width, normalized.height);
    drawablePaths = simplifyDrawablePaths(traced, Math.max(18, settings.detail - 10));
  }

  hooks.onProgress?.(`Prepared ${drawablePaths.length} free-flow contour strokes.`);

  hooks.onStage?.("optimize");
  hooks.onProgress?.("Optimizing free-flow pen traversal.");
  await nextPaint();
  const optimized = optimizeTraversal(drawablePaths);

  hooks.onStage?.("compile");
  hooks.onProgress?.("Compiling LogoDraw instruction bundle.");
  await nextPaint();
  const bundle = compileInstructions(optimized.paths, settings, {
    width: normalized.width,
    height: normalized.height,
  });

  return {
    bundle,
    metrics: {
      paths: optimized.paths.length,
      instructions: bundle.instructions.length,
      penTravel: optimized.penTravel,
      width: normalized.width,
      height: normalized.height,
    },
  };
}

function simplifyDrawablePaths(paths, detail) {
  return paths
    .map((path) => simplifyPath(path, simplificationTolerance(detail)))
    .filter((path) => path.length >= 2);
}

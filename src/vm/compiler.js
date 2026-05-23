export function compileInstructions(paths, settings, geometry) {
  const footerHeight = Math.max(96, Math.round(geometry.height * 0.14));
  const outputHeight = geometry.height + footerHeight;
  const instructions = [
    { op: "INIT", width: geometry.width, height: outputHeight, background: "#ffffff" },
    { op: "LAYER_BEGIN", name: "image" },
    { op: "PEN_COLOR", value: "#17201d" },
    { op: "PEN_WIDTH", value: settings.penWidth },
    { op: "PEN_UP" },
  ];

  for (const path of paths) {
    const first = path[0];
    instructions.push({ op: "MOVE_TO", x: roundCoord(first.x), y: roundCoord(first.y) });
    instructions.push({ op: "PEN_DOWN" });

    for (let i = 1; i < path.length; i++) {
      instructions.push({ op: "LINE_TO", x: roundCoord(path[i].x), y: roundCoord(path[i].y) });
    }

    instructions.push({ op: "PEN_UP" });
  }

  instructions.push({ op: "LAYER_END" });
  instructions.push({ op: "LAYER_BEGIN", name: "message" });
  instructions.push({
    op: "TEXT_RENDER",
    text: settings.message,
    x: roundCoord(geometry.width / 2),
    y: roundCoord(geometry.height + footerHeight * 0.58),
    size: Math.max(24, Math.round(geometry.width / 24)),
    align: "center",
  });
  instructions.push({ op: "LAYER_END" });
  instructions.push({ op: "END" });

  return {
    magic: "LDRAW",
    version: 1,
    createdAt: new Date().toISOString(),
    width: geometry.width,
    height: outputHeight,
    playback: { unitsPerSecond: settings.speed },
    instructions,
  };
}

function roundCoord(value) {
  return Math.round(value * 10) / 10;
}

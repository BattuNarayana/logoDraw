import { escapeXml } from "../utils/xml.js";

export function bundleToSvg(bundle) {
  const paths = [];
  const text = [];
  let current = [];
  let penDown = false;
  let penColor = "#17201d";
  let penWidth = 2;

  for (const instruction of bundle.instructions) {
    if (instruction.op === "PEN_COLOR") penColor = instruction.value;
    if (instruction.op === "PEN_WIDTH") penWidth = instruction.value;

    if (instruction.op === "PEN_UP") {
      penDown = false;
      if (current.length) {
        paths.push(`<path d="${current.join(" ")}" fill="none" stroke="${penColor}" stroke-width="${penWidth}" stroke-linecap="round" stroke-linejoin="round"/>`);
        current = [];
      }
    }

    if (instruction.op === "PEN_DOWN") penDown = true;
    if (instruction.op === "MOVE_TO") current.push(`M ${instruction.x} ${instruction.y}`);
    if (instruction.op === "LINE_TO" && penDown) current.push(`L ${instruction.x} ${instruction.y}`);

    if (instruction.op === "TEXT_RENDER") {
      const anchor = instruction.align === "center" ? "middle" : "start";
      text.push(`<text x="${instruction.x}" y="${instruction.y}" text-anchor="${anchor}" font-family="Georgia, serif" font-size="${instruction.size}" fill="${penColor}">${escapeXml(instruction.text)}</text>`);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${bundle.width} ${bundle.height}" width="${bundle.width}" height="${bundle.height}">
<rect width="100%" height="100%" fill="#ffffff"/>
${paths.join("\n")}
${text.join("\n")}
</svg>`;
}

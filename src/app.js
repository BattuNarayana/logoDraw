import { LocalJobService } from "./services/localJobService.js";
import { LogoDrawPlayer } from "./vm/player.js";
import { bundleToSvg } from "./exporters/svgExporter.js";
import { downloadBlob } from "./utils/download.js";

const STAGES = ["upload", "preprocess", "vectorize", "optimize", "compile", "render"];

const canvas = document.querySelector("#drawingCanvas");
const ctx = canvas.getContext("2d", { alpha: false });
const jobService = new LocalJobService();

const els = {
  imageInput: document.querySelector("#imageInput"),
  messageInput: document.querySelector("#messageInput"),
  styleInput: document.querySelector("#styleInput"),
  detailInput: document.querySelector("#detailInput"),
  speedInput: document.querySelector("#speedInput"),
  penWidthInput: document.querySelector("#penWidthInput"),
  processButton: document.querySelector("#processButton"),
  playButton: document.querySelector("#playButton"),
  restartButton: document.querySelector("#restartButton"),
  exportSvgButton: document.querySelector("#exportSvgButton"),
  exportBundleButton: document.querySelector("#exportBundleButton"),
  timelineInput: document.querySelector("#timelineInput"),
  progressLabel: document.querySelector("#progressLabel"),
  metrics: document.querySelector("#metrics"),
  pipelineList: document.querySelector("#pipelineList"),
};

let selectedFile = null;
let currentBundle = null;
let player = null;

resetCanvas();

els.imageInput.addEventListener("change", (event) => {
  selectedFile = event.target.files?.[0] ?? null;
  setStage("upload");
  setControlsEnabled(false);
  els.metrics.textContent = selectedFile
    ? `${selectedFile.name} ready for processing.`
    : "Upload an image to generate a replayable LogoDraw program.";
});

els.processButton.addEventListener("click", async () => {
  if (!selectedFile) {
    els.metrics.textContent = "Choose an image before processing.";
    return;
  }

  toggleBusy(true);
  setControlsEnabled(false);

  try {
    const job = await jobService.createDrawingJob(selectedFile, readSettings(), {
      onStage: setStage,
      onProgress: updateJobProgress,
    });

    currentBundle = job.bundle;
    player = new LogoDrawPlayer(canvas, currentBundle, onPlaybackProgress);
    player.seek(0);
    els.metrics.textContent = `${job.metrics.paths} paths, ${job.metrics.instructions} instructions, ${Math.round(job.metrics.penTravel)}px pen-up travel.`;
    setStage("render");
    setControlsEnabled(true);
  } catch (error) {
    console.error(error);
    els.metrics.textContent = `Processing failed: ${error.message}`;
  } finally {
    toggleBusy(false);
  }
});

els.playButton.addEventListener("click", () => {
  if (!player) return;

  if (player.isPlaying) {
    player.pause();
    els.playButton.textContent = "Play";
    return;
  }

  player.play();
  els.playButton.textContent = "Pause";
});

els.restartButton.addEventListener("click", () => {
  if (!player) return;

  player.pause();
  player.seek(0);
  player.play();
  els.playButton.textContent = "Pause";
});

els.timelineInput.addEventListener("input", () => {
  if (!player) return;

  player.pause();
  els.playButton.textContent = "Play";
  player.seek(Number(els.timelineInput.value) / 1000);
});

els.exportSvgButton.addEventListener("click", () => {
  if (!currentBundle) return;
  downloadBlob("logodraw-export.svg", "image/svg+xml", bundleToSvg(currentBundle));
});

els.exportBundleButton.addEventListener("click", () => {
  if (!currentBundle) return;
  downloadBlob("drawing.ldraw.json", "application/json", JSON.stringify(currentBundle, null, 2));
});

function readSettings() {
  return {
    detail: Number(els.detailInput.value),
    style: els.styleInput.value,
    speed: Number(els.speedInput.value),
    penWidth: Number(els.penWidthInput.value),
    message: els.messageInput.value.trim() || "Happy Birthday",
  };
}

function resetCanvas() {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function setStage(stage) {
  const activeIndex = STAGES.indexOf(stage);

  for (const item of els.pipelineList.querySelectorAll("li")) {
    const index = STAGES.indexOf(item.dataset.stage);
    item.classList.toggle("done", index < activeIndex || stage === "render");
    item.classList.toggle("active", index === activeIndex && stage !== "render");
  }
}

function setControlsEnabled(enabled) {
  els.playButton.disabled = !enabled;
  els.restartButton.disabled = !enabled;
  els.exportSvgButton.disabled = !enabled;
  els.exportBundleButton.disabled = !enabled;
  els.timelineInput.disabled = !enabled;
}

function toggleBusy(isBusy) {
  els.processButton.disabled = isBusy;
  els.processButton.textContent = isBusy ? "Processing..." : "Process image";
}

function updateJobProgress(message) {
  if (message) els.metrics.textContent = message;
}

function onPlaybackProgress(progress) {
  const bounded = Math.max(0, Math.min(1, progress));
  els.timelineInput.value = String(Math.round(bounded * 1000));
  els.progressLabel.textContent = `${Math.round(bounded * 100)}%`;
  if (bounded >= 1) els.playButton.textContent = "Play";
}

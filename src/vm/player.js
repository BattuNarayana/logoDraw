import { CanvasRenderer } from "../renderers/canvasRenderer.js";

export class LogoDrawPlayer {
  constructor(canvasElement, bundle, progressCallback) {
    this.renderer = new CanvasRenderer(canvasElement);
    this.bundle = bundle;
    this.instructions = bundle.instructions;
    this.progressCallback = progressCallback;
    this.cursor = 0;
    this.isPlaying = false;
    this.lastTick = 0;
    this.costBudget = 0;
    this.position = { x: 0, y: 0 };
  }

  play() {
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.lastTick = performance.now();
    requestAnimationFrame((time) => this.tick(time));
  }

  pause() {
    this.isPlaying = false;
  }

  seek(progress) {
    this.reset();
    const target = Math.floor(this.instructions.length * progress);

    while (this.cursor < target && this.cursor < this.instructions.length) {
      this.execute(this.instructions[this.cursor++]);
    }

    this.report();
  }

  reset() {
    this.renderer.reset(this.instructions[0]);
    this.cursor = 0;
    this.costBudget = 0;
    this.position = { x: 0, y: 0 };
  }

  tick(time) {
    if (!this.isPlaying) return;

    const elapsed = Math.max(0, time - this.lastTick);
    this.lastTick = time;
    this.costBudget += (elapsed / 1000) * this.bundle.playback.unitsPerSecond;

    while (this.cursor < this.instructions.length && this.costBudget > 0) {
      const instruction = this.instructions[this.cursor++];
      this.costBudget -= this.estimateCost(instruction);
      this.execute(instruction);
    }

    this.report();

    if (this.cursor >= this.instructions.length) {
      this.isPlaying = false;
      return;
    }

    requestAnimationFrame((nextTime) => this.tick(nextTime));
  }

  estimateCost(instruction) {
    if (instruction.op !== "LINE_TO") return 1;
    return Math.max(1, Math.hypot(instruction.x - this.position.x, instruction.y - this.position.y));
  }

  execute(instruction) {
    this.renderer.execute(instruction);

    if (instruction.op === "MOVE_TO" || instruction.op === "LINE_TO") {
      this.position = { x: instruction.x, y: instruction.y };
    }
  }

  report() {
    this.progressCallback(this.cursor / this.instructions.length);
  }
}

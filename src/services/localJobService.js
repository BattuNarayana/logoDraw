import { processImage } from "../pipeline/imageProcessor.js";
import { nextPaint } from "../utils/scheduler.js";

export class LocalJobService {
  constructor() {
    this.jobs = new Map();
  }

  async createDrawingJob(file, settings, hooks = {}) {
    const job = {
      id: crypto.randomUUID(),
      status: "PENDING",
      currentStage: "upload",
      fileName: file.name,
      createdAt: new Date().toISOString(),
      settings,
    };

    this.jobs.set(job.id, job);
    hooks.onStage?.("upload");
    hooks.onProgress?.(`${file.name} accepted. Creating local processing job.`);
    await nextPaint();

    const result = await processImage(file, settings, {
      onStage: (stage) => {
        job.currentStage = stage;
        hooks.onStage?.(stage);
      },
      onProgress: hooks.onProgress,
    });

    job.status = "COMPLETE";
    job.currentStage = "render";
    job.bundle = result.bundle;
    job.metrics = result.metrics;
    job.completedAt = new Date().toISOString();
    return job;
  }

  getJob(jobId) {
    return this.jobs.get(jobId) ?? null;
  }
}

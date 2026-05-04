import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";

import type { RewriteResult } from "@spiders/shared";
import type { SubmitRewriteJobsDto } from "../dto/rewrite/submit-rewrite-jobs.dto";

type JobStatus = "PENDING" | "RUNNING" | "DONE" | "ERROR";

type RewriteJobRecord = {
  jobId: string;
  userId: number;
  status: JobStatus;
  result?: RewriteResult;
};

@Injectable()
export class RewriteService {
  private readonly jobs = new Map<string, RewriteJobRecord>();

  submitJob(userId: number, dto: SubmitRewriteJobsDto): { jobId: string } {
    const jobId = randomUUID();

    const sourceText = dto.source.text;
    const rewriteText =
      dto.options.biasStripLevel >= 0.7 ? sourceText.replace(/\s+/g, " ").trim() : sourceText;

    const result: RewriteResult = {
      jobId,
      source: { text: sourceText },
      options: {
        biasStripLevel: dto.options.biasStripLevel,
        perspectivePreset: dto.options.perspectivePreset,
      },
      rewriteText,
      diff: { deletedSpans: [] },
      biasShiftSummary: {
        removedEmotion: dto.options.biasStripLevel >= 0.7,
        removedAttribution: dto.options.biasStripLevel >= 0.7,
        keptCoreFacts: true,
        rationale: "MVP 占位：未做真实语义剥离，先保证接口可跑通。",
      },
    };

    this.jobs.set(jobId, { jobId, userId, status: "DONE", result });
    return { jobId };
  }

  getJob(jobId: string, userId: number) {
    const job = this.jobs.get(jobId);
    if (!job || job.userId !== userId) return null;
    return { jobId: job.jobId, status: job.status, result: job.result };
  }
}


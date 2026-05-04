import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";

import type { ComparisonResult, JobStatusResponse, RenderingModel } from "@spiders/shared";
import type { SubmitCompareJobsDto } from "../dto/compare/submit-compare-jobs.dto";

type JobStatus = "PENDING" | "RUNNING" | "DONE" | "ERROR";

type CompareJobRecord = {
  jobId: string;
  userId: number;
  createdAt: Date;
  status: JobStatus;
  result?: ComparisonResult;
};

function buildRendering(text: string): RenderingModel {
  const cleanedText = text;
  return {
    cleanedText,
    paragraphs: [
      { id: "p1", text: cleanedText, startChar: 0, endChar: cleanedText.length },
    ],
    sentences: [
      {
        id: "s1",
        text: cleanedText,
        startChar: 0,
        endChar: cleanedText.length,
        paragraphId: "p1",
      },
    ],
  };
}

@Injectable()
export class CompareService {
  private readonly jobs = new Map<string, CompareJobRecord>();

  submitJob(userId: number, dto: SubmitCompareJobsDto): { jobId: string } {
    const jobId = randomUUID();

    const leftText =
      dto.left.inputType === "text" ? dto.left.text ?? "" : "（占位：已抓取 URL 内容）";
    const rightText =
      dto.right.inputType === "text" ? dto.right.text ?? "" : "（占位：已抓取 URL 内容）";

    const result: ComparisonResult = {
      jobId,
      event: { eventId: null, canonicalEventSignature: "MVP_EVENT" },
      left: { label: dto.left.label, rendering: buildRendering(leftText), eventFrames: [] },
      right: { label: dto.right.label, rendering: buildRendering(rightText), eventFrames: [] },
      venn: { consensusFacts: [], leftOnlyBias: [], rightOnlyBias: [] },
      comparisonSummary: {
        agreementRatio: 0,
        disagreementRatio: 0,
        rationale: "MVP 占位：尚未执行跨文档对齐与指代消解。",
      },
    };

    this.jobs.set(jobId, {
      jobId,
      userId,
      createdAt: new Date(),
      status: "DONE",
      result,
    });
    return { jobId };
  }

  getJob(jobId: string, userId: number): JobStatusResponse<ComparisonResult> | null {
    const job = this.jobs.get(jobId);
    if (!job || job.userId !== userId) return null;
    return { jobId, status: job.status, result: job.result };
  }
}


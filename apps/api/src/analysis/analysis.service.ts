import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";

import type { AnalysisResult } from "@spiders/shared";
import { AnalysisSocketGateway } from "../socket/analysis.socket.gateway";

import type { SubmitAnalysisJobDto } from "../dto/analysis/submit-analysis-job.dto";

// NOTE:
// For MVP: in-memory job store + simulated pipeline.

type TruthLabJobStatus = "PENDING" | "RUNNING" | "DONE" | "ERROR";

type AnalysisJobRecord = {
  jobId: string;
  userId: number;
  createdAt: Date;
  status: TruthLabJobStatus;
  currentStep?: string;
  progress: number;
  inputType: "url" | "text";
  inputUrl?: string | null;
  inputText?: string | null;
  result?: AnalysisResult;
};

function sliceEvidenceParagraphs(
  cleanedText: string,
  count: number,
): { startChar: number; endChar: number; text: string }[] {
  const len = cleanedText.length;
  if (len === 0) {
    return Array.from({ length: count }).map((_, i) => ({
      startChar: 0,
      endChar: 0,
      text: "",
    }));
  }
  const seg = Math.max(1, Math.floor(len / count));
  const out: { startChar: number; endChar: number; text: string }[] = [];
  for (let i = 0; i < count; i++) {
    const startChar = i * seg;
    const endChar = i === count - 1 ? len : Math.min(len, (i + 1) * seg);
    out.push({
      startChar,
      endChar,
      text: cleanedText.slice(startChar, endChar),
    });
  }
  return out;
}

function buildSimpleRendering(text: string) {
  const cleanedText = text;
  const paragraphs = [
    {
      id: "p1",
      text: cleanedText,
      startChar: 0,
      endChar: cleanedText.length,
    },
  ];

  // Split into "sentences" naively; for MVP mapping stability is more important than linguistic accuracy.
  const sentenceTexts = cleanedText
    .split(/([。！？!?]+)/)
    .reduce<string[]>((acc, cur, idx, arr) => {
      // pair punctuation with previous fragment
      if (cur.match(/^[。！？!?]+$/)) {
        const prev = acc.pop() ?? "";
        acc.push(prev + cur);
      } else {
        if (cur.trim().length > 0) acc.push(cur);
      }
      return acc;
    }, []);

  const sentences = sentenceTexts.length
    ? (() => {
        let cursor = 0;
        return sentenceTexts.map((s, i) => {
          // Find in remaining string for stable offsets.
          const idx = cleanedText.indexOf(s, cursor);
          const startChar = idx === -1 ? cursor : idx;
          const endChar = startChar + s.length;
          cursor = endChar;
          return {
            id: `s${i + 1}`,
            text: s,
            startChar,
            endChar,
            paragraphId: "p1",
          };
        });
      })()
    : [
        {
          id: "s1",
          text: cleanedText,
          startChar: 0,
          endChar: cleanedText.length,
          paragraphId: "p1",
        },
      ];

  return { cleanedText, paragraphs, sentences };
}

@Injectable()
export class AnalysisService {
  private readonly jobs = new Map<string, AnalysisJobRecord>();

  // eslint-disable-next-line no-useless-constructor
  constructor(private readonly socketGateway: AnalysisSocketGateway) {}

  submitTruthLabJob(userId: number, dto: SubmitAnalysisJobDto): { jobId: string } {
    const jobId = randomUUID();

    const record: AnalysisJobRecord = {
      jobId,
      userId,
      createdAt: new Date(),
      status: "RUNNING",
      progress: 0,
      inputType: dto.inputType,
      inputUrl: dto.inputType === "url" ? dto.url ?? null : null,
      inputText: dto.inputType === "text" ? dto.text ?? null : null,
    };

    this.jobs.set(jobId, record);
    void this.runTruthLabPipeline(record);
    return { jobId };
  }

  getJob(jobId: string, userId: number) {
    const job = this.jobs.get(jobId);
    if (!job || job.userId !== userId) return null;
    return {
      jobId: job.jobId,
      status: job.status,
      result: job.result,
    };
  }

  historyForUser(userId: number, cursor?: string, limit: number = 20) {
    const all = [...this.jobs.values()].filter((j) => j.userId === userId);
    all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    let startIndex = 0;
    if (cursor) {
      const cursorTime = Date.parse(cursor);
      startIndex = all.findIndex((j) => j.createdAt.getTime() < cursorTime);
      if (startIndex === -1) startIndex = all.length;
    }

    const slice = all.slice(startIndex, startIndex + limit);
    const nextCursor =
      slice.length === limit ? slice[slice.length - 1].createdAt.toISOString() : null;

    return {
      items: slice.map((j) => ({
        jobId: j.jobId,
        createdAt: j.createdAt.toISOString(),
        inputType: j.inputType,
        summary: this.summarizeInput(j),
      })),
      nextCursor,
    };
  }

  private summarizeInput(job: AnalysisJobRecord) {
    if (job.inputType === "text") {
      const t = job.inputText ?? "";
      return t.length > 64 ? t.slice(0, 64) + "..." : t;
    }
    return "URL 输入（已抓取/清洗）";
  }

  private async runTruthLabPipeline(job: AnalysisJobRecord) {
    const steps: { step: any; message: string }[] = [
      { step: "FETCH", message: "正在抓取网页..." },
      { step: "PARSE", message: "正在清洗与分段..." },
      { step: "EXTRACT", message: "正在识别主张与证据点..." },
      { step: "RAG_VERIFY", message: "正在核对历史数据..." },
      { step: "FALLACY_ANALYZE", message: "正在识别逻辑谬误..." },
      { step: "SCORE", message: "正在生成评分与解释..." },
      { step: "ANNOTATE", message: "正在生成可解释高亮标注..." },
      { step: "DONE", message: "完成分析" },
    ];

    const baseText =
      job.inputType === "text"
        ? job.inputText ?? ""
        : "（占位：已联网抓取并清洗的新闻文本）";

    const rendering = buildSimpleRendering(baseText);
    const evidenceParagraphsRaw = sliceEvidenceParagraphs(baseText, 3);

    // Emit each step status
    for (let i = 0; i < steps.length; i++) {
      const isDone = i === steps.length - 1;
      job.status = isDone ? "DONE" : "RUNNING";
      job.currentStep = steps[i].step;
      job.progress = Math.round((i / (steps.length - 1)) * 100);

      this.socketGateway.emitAnalysisStatus(job.jobId, {
        jobId: job.jobId,
        step: steps[i].step,
        status: isDone ? "DONE" : "RUNNING",
        message: steps[i].message,
        progress: job.progress,
      });

      if (isDone) break;
      // Simulate work time.
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 450));
    }

    const evidenceParagraphs = evidenceParagraphsRaw.map((p) => ({
      startChar: p.startChar,
      endChar: p.endChar,
      text: p.text,
      hasEvidence: true,
    }));

    const firstSentence = rendering.sentences[0];
    const annotations: AnalysisResult["annotations"] = firstSentence
      ? [
          {
            id: "a1",
            type: "EMOTIONAL_SPIN",
            severity: 0.7,
            dimensions: ["emotion"] as const,
            explanation: "示例注释：此片段包含情绪化表达（MVP 占位）。",
            startChar: firstSentence.startChar,
            endChar: Math.min(firstSentence.endChar, firstSentence.startChar + 40),
            quote: firstSentence.text.slice(0, 40),
            evidenceRefs: [],
          },
        ]
      : [];

    const result: AnalysisResult = {
      jobId: job.jobId,
      input: { inputType: job.inputType, url: job.inputUrl, text: job.inputText },
      event: { eventId: null, canonicalEventSignature: "MVP_EVENT" },

      rendering,
      scores: {
        factuality: { score0to10: 6, rationale: "MVP 占位评分" },
        emotion: { level: "MEDIUM", rationale: "MVP 占位：情绪负载中等" },
        stance: {
          lean: "NEUTRAL",
          interestBiasQualitative: { isPresent: false, label: null, rationale: "MVP 占位" },
        },
        logicalFallacies: [],
        sourceTransparency: { level: "LOW", rationale: "MVP 占位" },
      },
      evidenceParagraphs,
      annotations,
      extraction: { claims: [], entities: [] },

      stepPreview: [
        { step: "FETCH", status: "done", message: "正在抓取网页..." },
        { step: "PARSE", status: "done", message: "正在清洗与分段..." },
        { step: "EXTRACT", status: "done", message: "正在识别主张与证据点..." },
        { step: "RAG_VERIFY", status: "done", message: "正在核对历史数据..." },
        { step: "FALLACY_ANALYZE", status: "done", message: "正在识别逻辑谬误..." },
        { step: "SCORE", status: "done", message: "正在生成评分与解释..." },
        { step: "ANNOTATE", status: "done", message: "正在生成可解释高亮标注..." },
        { step: "DONE", status: "done", message: "完成分析" },
      ],
      audit: { authorityDomainsUsed: [], ragRetrievedCount: 0 },
    };

    job.result = result;
    this.socketGateway.emitAnalysisDone(job.jobId, result);
  }
}


import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "crypto";

import type {
  BiasMirrorResult,
  AlignedParagraphPair,
  BiasMirrorVennData,
  RenderingModel,
  ScoresModel,
  Annotation,
} from "@spiders/shared";
import { AnalysisSocketGateway } from "../socket/analysis.socket.gateway";
import type { SubmitBiasMirrorDto } from "../dto/bias-mirror/submit-bias-mirror.dto";

type BiasMirrorJobRecord = {
  jobId: string;
  userId: number;
  createdAt: Date;
  status: "PENDING" | "RUNNING" | "DONE" | "ERROR";
  result?: BiasMirrorResult;
  errorMessage?: string;
};

@Injectable()
export class BiasMirrorService {
  private readonly logger = new Logger(BiasMirrorService.name);
  private readonly jobs = new Map<string, BiasMirrorJobRecord>();

  constructor(private readonly socketGateway: AnalysisSocketGateway) {}

  /**
   * 提交偏见对照镜任务
   * 用户提供左右两个信息源，系统进行并行对比分析
   */
  submitBiasMirrorJob(userId: number, dto: SubmitBiasMirrorDto): { jobId: string } {
    const jobId = randomUUID();

    const record: BiasMirrorJobRecord = {
      jobId,
      userId,
      createdAt: new Date(),
      status: "RUNNING",
    };

    this.jobs.set(jobId, record);

    // 异步运行对比分析管道
    void this.runBiasMirrorPipeline(record, dto);

    return { jobId };
  }

  /**
   * 获取任务详情
   */
  getJob(jobId: string, userId: number) {
    const job = this.jobs.get(jobId);
    if (!job || job.userId !== userId) return null;

    return {
      jobId: job.jobId,
      status: job.status,
      result: job.result,
      errorMessage: job.errorMessage,
    };
  }

  /**
   * 获取用户的分析历史
   */
  historyForUser(userId: number, limit: number = 20) {
    const all = [...this.jobs.values()].filter((j) => j.userId === userId);
    all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return all.slice(0, limit).map((j) => ({
      jobId: j.jobId,
      status: j.status,
      createdAt: j.createdAt.toISOString(),
    }));
  }

  /**
   * 核心对比分析管道
   * 跨文档指代消解 (Cross-Document Coreference)
   * Venn图生成
   */
  private async runBiasMirrorPipeline(record: BiasMirrorJobRecord, dto: SubmitBiasMirrorDto) {
    try {
      // 步骤1: 分析两个信息源
      await this.analyzeSource(record, dto);

      // 步骤2: 执行跨文档核心指代消解
      await this.performCoreference(record, dto);

      // 步骤3: 提取共识和分歧
      await this.extractConsensusAndDivergence(record, dto);

      // 步骤4: 生成Venn图数据
      await this.generateVennDiagram(record, dto);

      record.status = "DONE";
      this.socketGateway.emitBiasMirrorDone(record.jobId, record.result!);
    } catch (error) {
      record.status = "ERROR";
      record.errorMessage = error instanceof Error ? error.message : "未知错误";
      this.logger.error(`Bias Mirror pipeline failed for job ${record.jobId}:`, error);
      this.socketGateway.emitBiasMirrorError(record.jobId, record.errorMessage);
    }
  }

  /**
   * 步骤1: 分别分析左右两个信息源
   */
  private async analyzeSource(record: BiasMirrorJobRecord, dto: SubmitBiasMirrorDto): Promise<void> {
    const leftText = dto.left.inputType === "text" ? dto.left.text || "示例文本" : "从URL获取的左侧内容";
    const rightText = dto.right.inputType === "text" ? dto.right.text || "示例文本" : "从URL获取的右侧内容";

    const leftRendering = this.buildRenderingModel(leftText);
    const rightRendering = this.buildRenderingModel(rightText);

    const leftScores = this.generateDummyScores();
    const rightScores = this.generateDummyScores();

    if (!record.result) {
      record.result = {
        jobId: record.jobId,
        event: { eventId: "event-1", canonicalEventSignature: "示例事件" },
        left: {
          label: dto.left.label,
          source: {
            inputType: dto.left.inputType,
            url: dto.left.url,
            text: dto.left.text,
          },
          rendering: leftRendering,
          scores: leftScores,
          annotations: [],
        },
        right: {
          label: dto.right.label,
          source: {
            inputType: dto.right.inputType,
            url: dto.right.url,
            text: dto.right.text,
          },
          rendering: rightRendering,
          scores: rightScores,
          annotations: [],
        },
        alignedParagraphs: [],
        venn: { consensusFacts: [], leftOnlyBias: [], rightOnlyBias: [] },
        comparisonSummary: {
          agreementRatio: 0,
          disagreementRatio: 0,
          neutralDifferenceRatio: 0,
          rationale: "",
          keyConflicts: [],
        },
        completedAt: new Date().toISOString(),
      };
    }

    this.logger.log(`Analyzed sources for Bias Mirror job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤2: 执行跨文档核心指代消解 (Cross-Document Coreference)
   * 识别两篇文章中描述相同内容的段落
   */
  private async performCoreference(record: BiasMirrorJobRecord, dto: SubmitBiasMirrorDto): Promise<void> {
    if (!record.result) return;

    // 虚拟的段落对齐结果
    const alignedParagraphs: AlignedParagraphPair[] = [
      {
        leftParagraphId: "p1",
        rightParagraphId: "p1",
        alignment: "CONSENSUS",
        alignmentScore: 0.95,
        topic: "事件背景",
        leftText: "左侧内容示例",
        rightText: "右侧内容示例",
        consensusRatio: 0.85,
        differenceReason: "用词略有不同，但核心事实一致",
      },
      {
        leftParagraphId: "p2",
        rightParagraphId: "p2",
        alignment: "CONFLICTING",
        alignmentScore: 0.45,
        topic: "因果关系",
        leftText: "左侧观点",
        rightText: "右侧观点",
        consensusRatio: 0.3,
        differenceReason: "两侧对事件原因的解读截然不同",
      },
    ];

    record.result.alignedParagraphs = alignedParagraphs;

    this.logger.log(`Performed coreference resolution for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  /**
   * 步骤3: 提取共识和分歧
   */
  private async extractConsensusAndDivergence(record: BiasMirrorJobRecord, dto: SubmitBiasMirrorDto): Promise<void> {
    if (!record.result) return;

    // Venn图数据
    const vennData: BiasMirrorVennData = {
      consensusFacts: [
        {
          fact: "事件发生在特定时间和地点",
          leftEvidence: "左侧提到的日期和位置",
          rightEvidence: "右侧提到的相同日期和位置",
          sharedCertainty: 0.95,
        },
        {
          fact: "涉及的主要角色",
          leftEvidence: "左侧提到的人物",
          rightEvidence: "右侧提到的相同人物",
          sharedCertainty: 0.9,
        },
      ],
      leftOnlyBias: [
        {
          claim: "对事件的负面评价",
          type: "EMOTIONAL_SLANT",
          rationale: "左侧使用了谴责性语言，右侧保持中立",
        },
        {
          claim: "某些细节的强调",
          type: "OMISSION",
          rationale: "左侧重点关注某个方面，右侧未提及",
        },
      ],
      rightOnlyBias: [
        {
          claim: "替代性解释",
          type: "INTERPRETATION",
          rationale: "右侧提出了左侧未考虑的其他可能性",
        },
      ],
    };

    record.result.venn = vennData;

    const agreementRatio = 0.65;
    const disagreementRatio = 0.25;
    const neutralDifferenceRatio = 0.1;

    record.result.comparisonSummary = {
      agreementRatio,
      disagreementRatio,
      neutralDifferenceRatio,
      rationale: `两篇文章在基本事实上有较高共识(${(agreementRatio * 100).toFixed(0)}%)，但在解读和立场上存在明显差异`,
      keyConflicts: ["对事件原因的不同解释", "对参与者动机的不同评判"],
    };

    this.logger.log(`Extracted consensus and divergence for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤4: 生成Venn图数据已在步骤3中完成
   */
  private async generateVennDiagram(record: BiasMirrorJobRecord, dto: SubmitBiasMirrorDto): Promise<void> {
    // Venn图数据已在extractConsensusAndDivergence中生成
    this.logger.log(`Generated Venn diagram for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  /**
   * 辅助: 构建渲染模型
   */
  private buildRenderingModel(text: string): RenderingModel {
    const cleanedText = text.trim();
    const paragraphs = [
      {
        id: "p1",
        text: cleanedText,
        startChar: 0,
        endChar: cleanedText.length,
      },
    ];

    const sentenceTexts = cleanedText
      .split(/([。！？!?]+)/)
      .reduce<string[]>((acc, cur) => {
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

  /**
   * 辅助: 生成虚拟评分
   */
  private generateDummyScores(): ScoresModel {
    return {
      factuality: {
        score0to10: 7,
        rationale: "大部分声明有支持证据",
      },
      emotion: {
        level: "MEDIUM",
        rationale: "包含一定的情感化语言",
      },
      stance: {
        lean: "NEUTRAL",
        interestBiasQualitative: {
          isPresent: false,
          label: null,
          rationale: "整体保持相对客观立场",
        },
      },
      logicalFallacies: [],
      sourceTransparency: {
        level: "MEDIUM",
        rationale: "部分引用来源明确",
      },
    };
  }
}

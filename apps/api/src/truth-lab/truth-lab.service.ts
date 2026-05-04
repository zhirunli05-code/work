import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "crypto";

import type {
  TruthLabResult,
  TruthLabProcessStatus,
  TruthLabHighlight,
  ScoresModel,
  Annotation,
  AnalysisExtractionModel,
  RenderingModel,
} from "@spiders/shared";
import { AnalysisSocketGateway } from "../socket/analysis.socket.gateway";
import type { SubmitTruthLabDto } from "../dto/truth-lab/submit-truth-lab.dto";

type TruthLabJobRecord = {
  jobId: string;
  userId: number;
  createdAt: Date;
  status: "PENDING" | "RUNNING" | "DONE" | "ERROR";
  inputType: "url" | "text";
  inputUrl?: string | null;
  inputText?: string | null;
  result?: TruthLabResult;
  processSteps: TruthLabProcessStatus[];
  errorMessage?: string;
};

@Injectable()
export class TruthLabService {
  private readonly logger = new Logger(TruthLabService.name);
  private readonly jobs = new Map<string, TruthLabJobRecord>();

  constructor(private readonly socketGateway: AnalysisSocketGateway) {}

  /**
   * 提交真相实验室任务
   * 用户粘贴URL或文本，系统开始实时分析
   */
  submitTruthLabJob(userId: number, dto: SubmitTruthLabDto): { jobId: string } {
    const jobId = randomUUID();

    const record: TruthLabJobRecord = {
      jobId,
      userId,
      createdAt: new Date(),
      status: "RUNNING",
      inputType: dto.inputType,
      inputUrl: dto.inputType === "url" ? dto.url ?? null : null,
      inputText: dto.inputType === "text" ? dto.text ?? null : null,
      processSteps: [],
    };

    this.jobs.set(jobId, record);

    // 异步运行分析管道，不阻塞请求返回
    void this.runTruthLabPipeline(record, dto.emitPartials ?? true);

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
      processSteps: job.processSteps,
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
      inputType: j.inputType,
      createdAt: j.createdAt.toISOString(),
    }));
  }

  /**
   * 核心分析管道
   * 真相实验室实时推送每个步骤的进度
   */
  private async runTruthLabPipeline(record: TruthLabJobRecord, emitPartials: boolean) {
    try {
      const steps: Array<{
        step: "FETCH_WEBPAGE" | "PARSE_CONTENT" | "EXTRACT_CLAIMS" | "VERIFY_AGAINST_SOURCES" | "DETECT_LOGICAL_FALLACIES" | "GENERATE_SCORES" | "CREATE_ANNOTATIONS" | "COMPLETE";
        executeStep: () => Promise<void>;
      }> = [
        {
          step: "FETCH_WEBPAGE",
          executeStep: () => this.fetchWebpage(record),
        },
        {
          step: "PARSE_CONTENT",
          executeStep: () => this.parseContent(record),
        },
        {
          step: "EXTRACT_CLAIMS",
          executeStep: () => this.extractClaims(record),
        },
        {
          step: "VERIFY_AGAINST_SOURCES",
          executeStep: () => this.verifyAgainstSources(record),
        },
        {
          step: "DETECT_LOGICAL_FALLACIES",
          executeStep: () => this.detectLogicalFallacies(record),
        },
        {
          step: "GENERATE_SCORES",
          executeStep: () => this.generateScores(record),
        },
        {
          step: "CREATE_ANNOTATIONS",
          executeStep: () => this.createAnnotations(record),
        },
      ];

      for (const { step, executeStep } of steps) {
        if (record.status === "RUNNING") {
          const startTime = new Date();
          try {
            await executeStep();

            const processStep: TruthLabProcessStatus = {
              step,
              status: "DONE",
              message: `步骤 "${this.getStepLabel(step)}" 完成`,
              progress: Math.round(((steps.indexOf({ step, executeStep })) / steps.length) * 100),
              startTime: startTime.toISOString(),
              endTime: new Date().toISOString(),
            };

            record.processSteps.push(processStep);

            if (emitPartials) {
              this.socketGateway.emitTruthLabStatusUpdate(record.jobId, {
                jobId: record.jobId,
                currentStep: step,
                progress: processStep.progress,
                message: processStep.message,
              });
            }
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "未知错误";
            const processStep: TruthLabProcessStatus = {
              step,
              status: "ERROR",
              message: `步骤失败: ${errorMessage}`,
              progress: Math.round(((steps.indexOf({ step, executeStep })) / steps.length) * 100),
              startTime: startTime.toISOString(),
              errorDetails: errorMessage,
            };

            record.processSteps.push(processStep);
            throw error;
          }
        }
      }

      // 标记完成
      record.status = "DONE";
      const completionStep: TruthLabProcessStatus = {
        step: "COMPLETE",
        status: "DONE",
        message: "分析完成",
        progress: 100,
        startTime: record.processSteps[0]?.startTime ?? new Date().toISOString(),
        endTime: new Date().toISOString(),
      };
      record.processSteps.push(completionStep);

      // 发送完成事件
      this.socketGateway.emitTruthLabDone(record.jobId, record.result!);
    } catch (error) {
      record.status = "ERROR";
      record.errorMessage = error instanceof Error ? error.message : "未知错误";
      this.logger.error(`Truth Lab pipeline failed for job ${record.jobId}:`, error);
      this.socketGateway.emitTruthLabError(record.jobId, record.errorMessage);
    }
  }

  /**
   * 步骤1: 获取网页内容
   */
  private async fetchWebpage(record: TruthLabJobRecord): Promise<void> {
    if (record.inputType === "text") {
      // 对于文本输入，跳过此步骤
      return;
    }

    // 模拟网页抓取
    await new Promise((resolve) => setTimeout(resolve, 500));

    if (!record.inputUrl) {
      throw new Error("URL不可用");
    }

    this.logger.log(`Fetched webpage from ${record.inputUrl}`);
  }

  /**
   * 步骤2: 解析内容
   */
  private async parseContent(record: TruthLabJobRecord): Promise<void> {
    const text = record.inputText || "示例文本内容";
    const rendering = this.buildRenderingModel(text);

    // 存储到结果对象中
    if (!record.result) {
      record.result = this.initializeResultObject(record);
    }
    record.result.rendering = rendering;

    this.logger.log(`Parsed content for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤3: 提取声明/论点
   */
  private async extractClaims(record: TruthLabJobRecord): Promise<void> {
    if (!record.result) {
      record.result = this.initializeResultObject(record);
    }

    // 模拟声明提取
    const text = record.inputText || "示例文本";
    record.result.extraction = {
      claims: [
        {
          claimId: "claim-1",
          claimText: "这是一个示例声明",
          startChar: 0,
          endChar: 10,
          verified: false,
        },
      ],
      entities: ["实体1", "实体2"],
    };

    this.logger.log(`Extracted claims for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  /**
   * 步骤4: 验证声明来源
   */
  private async verifyAgainstSources(record: TruthLabJobRecord): Promise<void> {
    if (!record.result) {
      record.result = this.initializeResultObject(record);
    }

    // 模拟事实核查
    this.logger.log(`Verifying sources for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 600));
  }

  /**
   * 步骤5: 检测逻辑谬误
   */
  private async detectLogicalFallacies(record: TruthLabJobRecord): Promise<void> {
    if (!record.result) {
      record.result = this.initializeResultObject(record);
    }

    // 生成虚拟的高亮标注
    const highlights: TruthLabHighlight[] = [
      {
        id: "highlight-1",
        type: "LOGICAL_FALLACY",
        startChar: 0,
        endChar: 20,
        quote: "示例引用",
        explanation: "这里使用了'诉诸情感'的误导手法",
        severity: 7,
      },
    ];

    record.result.highlights = highlights;

    this.logger.log(`Detected logical fallacies for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  /**
   * 步骤6: 生成评分
   */
  private async generateScores(record: TruthLabJobRecord): Promise<void> {
    if (!record.result) {
      record.result = this.initializeResultObject(record);
    }

    record.result.scores = {
      factuality: {
        score0to10: 7,
        rationale: "大部分声明有支持证据，但存在部分偏差",
      },
      emotion: {
        level: "MEDIUM",
        rationale: "文本包含一定的情感化语言",
      },
      stance: {
        lean: "NEUTRAL",
        interestBiasQualitative: {
          isPresent: false,
          label: null,
          rationale: "整体保持相对客观立场",
        },
      },
      logicalFallacies: [
        {
          type: "APPEAL_TO_AUTHORITY",
          evidence: "不当引用权威",
          severity: 5,
        },
      ],
      sourceTransparency: {
        level: "MEDIUM",
        rationale: "部分引用来源不明",
      },
    };

    this.logger.log(`Generated scores for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤7: 创建标注
   */
  private async createAnnotations(record: TruthLabJobRecord): Promise<void> {
    if (!record.result) {
      record.result = this.initializeResultObject(record);
    }

    record.result.annotations = [
      {
        id: "annotation-1",
        type: "FALLACY",
        severity: 7,
        dimensions: ["logicalFallacies"],
        explanation: "此句采用了'诉诸情感'的误导手法",
        startChar: 0,
        endChar: 20,
        quote: "示例文本",
        evidenceRefs: [
          {
            title: "参考来源",
            url: "https://example.com",
            matchExcerpt: "相关内容",
          },
        ],
      },
    ];

    this.logger.log(`Created annotations for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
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

    // 按句子分割
    const sentenceTexts = cleanedText
      .split(/([。！？!?]+)/)
      .reduce<string[]>((acc, cur, idx, arr) => {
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
   * 辅助: 初始化结果对象
   */
  private initializeResultObject(record: TruthLabJobRecord): TruthLabResult {
    return {
      jobId: record.jobId,
      input: {
        inputType: record.inputType,
        url: record.inputUrl ?? undefined,
        text: record.inputText ?? undefined,
      },
      scores: {
        factuality: { score0to10: 0, rationale: "" },
        emotion: { level: "LOW", rationale: "" },
        stance: { lean: "NEUTRAL", interestBiasQualitative: { isPresent: false, label: null, rationale: "" } },
        logicalFallacies: [],
        sourceTransparency: { level: "LOW", rationale: "" },
      },
      annotations: [],
      highlights: [],
      extraction: { claims: [], entities: [] },
      processSteps: [],
      completedAt: new Date().toISOString(),
    };
  }

  /**
   * 获取步骤标签
   */
  private getStepLabel(step: string): string {
    const labels: Record<string, string> = {
      FETCH_WEBPAGE: "抓取网页",
      PARSE_CONTENT: "解析内容",
      EXTRACT_CLAIMS: "提取声明",
      VERIFY_AGAINST_SOURCES: "核查来源",
      DETECT_LOGICAL_FALLACIES: "检测逻辑谬误",
      GENERATE_SCORES: "生成评分",
      CREATE_ANNOTATIONS: "创建标注",
      COMPLETE: "完成",
    };
    return labels[step] || step;
  }
}

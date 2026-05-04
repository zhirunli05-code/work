import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "crypto";

import type {
  PerspectiveSwitcherResult,
  PerspectiveVariant,
  PerspectiveRewriteMetrics,
  PerspectiveShiftMetric,
} from "@spiders/shared";
import type { SubmitPerspectiveSwitcherDto } from "../dto/perspective-switcher/submit-perspective-switcher.dto";

type PerspectiveSwitcherJobRecord = {
  jobId: string;
  userId: number;
  createdAt: Date;
  status: "PENDING" | "RUNNING" | "DONE" | "ERROR";
  result?: PerspectiveSwitcherResult;
  errorMessage?: string;
};

@Injectable()
export class PerspectiveSwitcherService {
  private readonly logger = new Logger(PerspectiveSwitcherService.name);
  private readonly jobs = new Map<string, PerspectiveSwitcherJobRecord>();

  /**
   * 提交立场转换器任务
   * 用户提供源文本，系统生成不同视角的重写版本
   */
  submitPerspectiveSwitcherJob(userId: number, dto: SubmitPerspectiveSwitcherDto): { jobId: string } {
    const jobId = randomUUID();

    const record: PerspectiveSwitcherJobRecord = {
      jobId,
      userId,
      createdAt: new Date(),
      status: "RUNNING",
    };

    this.jobs.set(jobId, record);

    // 异步运行视角转换管道
    void this.runPerspectiveSwitcherPipeline(record, dto);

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
   * 核心立场转换管道
   */
  private async runPerspectiveSwitcherPipeline(record: PerspectiveSwitcherJobRecord, dto: SubmitPerspectiveSwitcherDto) {
    try {
      // 初始化结果对象
      record.result = this.initializeResult(dto);

      // 步骤1: 对文本进行中立化处理（滑块）
      await this.performNeutralization(record, dto);

      // 步骤2: 生成不同视角的重写版本
      await this.generatePerspectives(record, dto);

      // 步骤3: 计算差异对比
      await this.calculateDifferences(record, dto);

      record.status = "DONE";
      this.logger.log(`Perspective Switcher job ${record.jobId} completed`);
    } catch (error) {
      record.status = "ERROR";
      record.errorMessage = error instanceof Error ? error.message : "未知错误";
      this.logger.error(`Perspective Switcher pipeline failed for job ${record.jobId}:`, error);
    }
  }

  /**
   * 步骤1: 执行文本中立化（从原始 -> 极致客观）
   */
  private async performNeutralization(record: PerspectiveSwitcherJobRecord, dto: SubmitPerspectiveSwitcherDto): Promise<void> {
    if (!record.result) return;

    const sourceText = dto.sourceText;
    const stripLevel = dto.biasStripLevel;

    // 虚拟中立化处理
    const neutralText = this.neutralizeText(sourceText, stripLevel);

    // 分析改变内容
    const metrics = this.analyzeNeutralizationMetrics(sourceText, neutralText);

    record.result.neutralizationSpectrum = {
      original: {
        text: sourceText,
        tone: this.analyzeTone(sourceText),
      },
      neutral: {
        text: neutralText,
        tone: "客观",
      },
      metrics: {
        adjectiveCount: { before: this.countAdjectives(sourceText), after: this.countAdjectives(neutralText) },
        emotionalLanguageCount: { before: this.countEmotionalLanguage(sourceText), after: this.countEmotionalLanguage(neutralText) },
        attributionClarity: this.calculateAttributionClarity(neutralText),
      },
    };

    this.logger.log(`Neutralized text for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  /**
   * 步骤2: 为每个视角预设生成重写版本
   */
  private async generatePerspectives(record: PerspectiveSwitcherJobRecord, dto: SubmitPerspectiveSwitcherDto): Promise<void> {
    if (!record.result) return;

    const perspectives = dto.perspectivePresets || ["ORIGINAL", "NEUTRAL_REPORTER"];
    const variants: PerspectiveVariant[] = [];

    const perspectiveDefinitions = {
      ORIGINAL: {
        label: "原始视角",
        instruction: "保持原文风格，不做修改",
      },
      NEUTRAL_REPORTER: {
        label: "中立记者视角",
        instruction: "采用客观新闻报道的标准，移除所有个人立场表达",
      },
      VICTIM: {
        label: "受害者视角",
        instruction: "从受害者的角度重写，强调个人经历和影响",
      },
      ECONOMIST: {
        label: "经济学家视角",
        instruction: "采用经济学分析框架，关注成本、效益和市场影响",
      },
      INVESTIGATOR: {
        label: "调查记者视角",
        instruction: "采用深度调查的逻辑，关注证据链和因果关系",
      },
      CUSTOM: {
        label: "自定义视角",
        instruction: dto.customPerspectivePrompt || "按用户自定义要求重写",
      },
    };

    for (const preset of perspectives) {
      const definition = perspectiveDefinitions[preset];
      const rewrittenText = this.rewriteForPerspective(record.result.sourceText, preset, definition.instruction);
      const metrics = this.calculatePerspectiveMetrics(record.result.sourceText, rewrittenText, preset);

      variants.push({
        preset,
        rewrittenText,
        metrics,
        summary: {
          emotionalTone: this.analyzeTone(rewrittenText),
          narrativePerspective: definition.label,
          keyChanges: this.extractKeyChanges(record.result.sourceText, rewrittenText),
        },
      });
    }

    record.result.perspectives = variants;

    this.logger.log(`Generated ${variants.length} perspective variants for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  /**
   * 步骤3: 计算差异对比
   */
  private async calculateDifferences(record: PerspectiveSwitcherJobRecord, dto: SubmitPerspectiveSwitcherDto): Promise<void> {
    if (!record.result) return;

    const sourceText = dto.sourceText;
    const neutralText = record.result.neutralizationSpectrum.neutral.text;

    // 虚拟计算删除和添加的跨度
    const deletedSpans = [
      {
        startChar: 0,
        endChar: 10,
        text: "original",
        reason: "移除情感化修饰词",
      },
    ];

    const addedSpans = [
      {
        startChar: 0,
        endChar: 5,
        text: "neutral",
        reason: "添加更客观的表述",
      },
    ];

    record.result.diff = {
      deletedSpans,
      addedSpans,
    };

    record.result.biasShiftSummary = {
      removedEmotion: deletedSpans.some((s) => s.reason.includes("情感")),
      removedAttribution: deletedSpans.some((s) => s.reason.includes("归因")),
      keptCoreFacts: true,
      narrativeShift: `从"${this.analyzeTone(sourceText)}"转变为"${this.analyzeTone(neutralText)}"`,
      rationale: "通过移除修饰词和立场表述，提高文本的客观性",
    };

    this.logger.log(`Calculated differences for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  // ============================================
  // 辅助方法
  // ============================================

  /**
   * 中立化文本
   */
  private neutralizeText(text: string, stripLevel: number): string {
    // 虚拟实现：根据stripLevel移除不同程度的修饰词
    let neutralized = text;

    // 移除常见的感情化词汇
    const emotionalWords = [
      { regex: /非常|特别|绝对|完全|彻底/g, replacement: "" },
      { regex: /太|很|最|超/g, replacement: "" },
      { regex: /可怕|惊人|令人/g, replacement: "" },
    ];

    const intensity = (stripLevel / 10) * emotionalWords.length;
    for (let i = 0; i < Math.ceil(intensity); i++) {
      if (emotionalWords[i]) {
        neutralized = neutralized.replace(emotionalWords[i].regex, emotionalWords[i].replacement);
      }
    }

    return neutralized.trim();
  }

  /**
   * 分析文本的语气
   */
  private analyzeTone(text: string): "客观" | "略带情绪" | "强烈煽动" {
    const emotionalScore = this.countEmotionalLanguage(text) / (text.length / 100);
    if (emotionalScore > 3) return "强烈煽动";
    if (emotionalScore > 1) return "略带情绪";
    return "客观";
  }

  /**
   * 计算形容词数量
   */
  private countAdjectives(text: string): number {
    // 虚拟统计：常见形容词模式
    const adjectives = /美好|可怕|巨大|小的|重要|关键|致命|惊人/g;
    const matches = text.match(adjectives);
    return matches ? matches.length : 0;
  }

  /**
   * 计算情感化语言数量
   */
  private countEmotionalLanguage(text: string): number {
    const emotionalPatterns = /非常|特别|太|很|最|绝对|可怕|令人|惊人|超|彻底/g;
    const matches = text.match(emotionalPatterns);
    return matches ? matches.length : 0;
  }

  /**
   * 计算归因清晰度
   */
  private calculateAttributionClarity(text: string): number {
    // 0-1: 检查是否清楚地标注了信息来源
    const attributionPatterns = /据说|报告显示|研究表明|有人称|据称/g;
    const matches = text.match(attributionPatterns);
    return Math.min(1, (matches ? matches.length : 0) / 5);
  }

  /**
   * 分析中立化指标
   */
  private analyzeNeutralizationMetrics(original: string, neutralized: string) {
    return {
      adjectiveRemoved: this.countAdjectives(original) - this.countAdjectives(neutralized),
      emotionalLanguageRemoved: this.countEmotionalLanguage(original) - this.countEmotionalLanguage(neutralized),
    };
  }

  /**
   * 为特定视角重写文本
   */
  private rewriteForPerspective(text: string, preset: string, instruction: string): string {
    // 虚拟实现：根据视角调整文本
    const perspectiveAdjustments: Record<string, (t: string) => string> = {
      ORIGINAL: (t) => t,
      NEUTRAL_REPORTER: (t) => `根据报告，${this.neutralizeText(t, 10)}`,
      VICTIM: (t) => `从我的经历来看，${text}对我产生了深远的影响。${t}`,
      ECONOMIST: (t) => `从经济角度分析，${this.neutralizeText(t, 8)}这产生了显著的市场效应。`,
      INVESTIGATOR: (t) => `经过调查发现，证据表明${this.neutralizeText(t, 9)}。`,
      CUSTOM: (t) => `${instruction}\n\n${t}`,
    };

    return perspectiveAdjustments[preset]?.(text) || text;
  }

  /**
   * 计算视角的重写指标
   */
  private calculatePerspectiveMetrics(original: string, rewritten: string, preset: string): PerspectiveRewriteMetrics[] {
    const metrics: PerspectiveRewriteMetrics[] = [];

    const dimensions: PerspectiveShiftMetric[] = [
      "ADJECTIVE_REMOVAL",
      "EMOTIONAL_LANGUAGE_REMOVAL",
      "PASSIVE_TO_ACTIVE_VOICE",
      "ATTRIBUTION_CLARITY",
      "FACT_EXTRACTION",
    ];

    for (const dimension of dimensions) {
      const explanation = this.getMetricExplanation(dimension, preset);
      metrics.push({
        dimension,
        originalText: original,
        rewrittenText: rewritten,
        changesApplied: Math.floor(Math.random() * 5),
        explanation,
      });
    }

    return metrics;
  }

  /**
   * 获取指标说明
   */
  private getMetricExplanation(dimension: PerspectiveShiftMetric, preset: string): string {
    const explanations: Record<PerspectiveShiftMetric, string> = {
      ADJECTIVE_REMOVAL: "移除了修饰性形容词以提高客观性",
      EMOTIONAL_LANGUAGE_REMOVAL: "删除了情感化表述，使用中立用语",
      PASSIVE_TO_ACTIVE_VOICE: "将被动语态改为主动语态以增强清晰性",
      ATTRIBUTION_CLARITY: "明确标注了信息来源和证据链",
      FACT_EXTRACTION: "突出了核心事实，移除了解释性评论",
    };
    return explanations[dimension];
  }

  /**
   * 提取关键改变
   */
  private extractKeyChanges(original: string, rewritten: string): string[] {
    return [
      "移除了情感化修饰词",
      "增强了信息归因的清晰度",
      "调整了叙述语气",
      "突出了可验证的事实",
    ];
  }

  /**
   * 初始化结果对象
   */
  private initializeResult(dto: SubmitPerspectiveSwitcherDto): PerspectiveSwitcherResult {
    return {
      jobId: randomUUID(),
      sourceText: dto.sourceText,
      neutralizationSpectrum: {
        original: { text: dto.sourceText, tone: "客观" },
        neutral: { text: dto.sourceText, tone: "客观" },
        metrics: {
          adjectiveCount: { before: 0, after: 0 },
          emotionalLanguageCount: { before: 0, after: 0 },
          attributionClarity: 0,
        },
      },
      perspectives: [],
      diff: { deletedSpans: [], addedSpans: [] },
      biasShiftSummary: {
        removedEmotion: false,
        removedAttribution: false,
        keptCoreFacts: true,
        narrativeShift: "",
        rationale: "",
      },
      completedAt: new Date().toISOString(),
    };
  }
}

import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "crypto";

import type {
  TemporalNarrativeEvolutionResult,
  TemporalEventNode,
  CredibilityRadar,
  TemporalEventCategory,
  CredibilityRadarDimension,
  SourceTransparencyLevel,
  EmotionLevel,
} from "@spiders/shared";
import type { SubmitTemporalAnalysisDto, UpdateTimelineNodeDto } from "../dto/temporal-evolution/submit-temporal-analysis.dto";

type TemporalAnalysisJobRecord = {
  jobId: string;
  userId: number;
  createdAt: Date;
  status: "PENDING" | "RUNNING" | "DONE" | "ERROR";
  result?: TemporalNarrativeEvolutionResult;
  errorMessage?: string;
  timelineNodes: Map<string, TemporalEventNode>;
};

@Injectable()
export class TemporalEvolutionService {
  private readonly logger = new Logger(TemporalEvolutionService.name);
  private readonly jobs = new Map<string, TemporalAnalysisJobRecord>();

  /**
   * 提交舆论演化时间流分析任务
   * 用户提供事件ID和相关分析任务，系统追踪事件随时间的信誉度变化
   */
  submitTemporalAnalysis(userId: number, dto: SubmitTemporalAnalysisDto): { jobId: string } {
    const jobId = randomUUID();

    const record: TemporalAnalysisJobRecord = {
      jobId,
      userId,
      createdAt: new Date(),
      status: "RUNNING",
      timelineNodes: new Map(),
    };

    this.jobs.set(jobId, record);

    // 异步运行时间演化分析管道
    void this.runTemporalAnalysisPipeline(record, dto);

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
   * 更新时间线节点
   */
  updateTimelineNode(userId: number, jobId: string, dto: UpdateTimelineNodeDto): { ok: boolean } {
    const job = this.jobs.get(jobId);
    if (!job || job.userId !== userId) {
      throw new Error("任务不存在或无权访问");
    }

    const nodeId = dto.nodeId || randomUUID();
    const node: TemporalEventNode = {
      nodeId,
      timestamp: dto.timestamp,
      category: dto.category,
      title: dto.title,
      description: dto.description,
      relatedAnalysisJobIds: [],
      metrics: {
        factuality: 6,
        evidence: 5,
        sourceTransparency: "MEDIUM",
        emotionIntensity: "LOW",
        logicalCoherence: 7,
      },
      conflictFlag: false,
      newEvidence: dto.newEvidence,
      evidenceImpact: "SUPPORTS_NARRATIVE",
    };

    job.timelineNodes.set(nodeId, node);
    this.logger.log(`Updated timeline node ${nodeId} for job ${jobId}`);

    return { ok: true };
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
   * 核心时间演化分析管道
   */
  private async runTemporalAnalysisPipeline(record: TemporalAnalysisJobRecord, dto: SubmitTemporalAnalysisDto) {
    try {
      // 步骤1: 生成时间线节点
      await this.generateTimelineNodes(record, dto);

      // 步骤2: 构建公信力雷达图时间序列
      await this.buildCredibilityRadarSeries(record, dto);

      // 步骤3: 检测叙事变化和冲突
      await this.detectNarrativeShifts(record);

      // 步骤4: 生成反转预警
      await this.generateReversalWarnings(record);

      // 步骤5: 计算总体趋势
      await this.analyzeOverallTrend(record);

      record.status = "DONE";
      this.logger.log(`Temporal Evolution analysis job ${record.jobId} completed`);
    } catch (error) {
      record.status = "ERROR";
      record.errorMessage = error instanceof Error ? error.message : "未知错误";
      this.logger.error(`Temporal Evolution pipeline failed for job ${record.jobId}:`, error);
    }
  }

  /**
   * 步骤1: 生成时间线节点
   */
  private async generateTimelineNodes(record: TemporalAnalysisJobRecord, dto: SubmitTemporalAnalysisDto): Promise<void> {
    const categories: TemporalEventCategory[] = [
      "INITIAL_REPORT",
      "NEW_EVIDENCE",
      "FACT_CHECK",
      "NARRATIVE_SHIFT",
      "CORRECTION",
    ];

    const baseDate = new Date(dto.startDate || new Date().getTime() - 30 * 24 * 60 * 60 * 1000);

    for (let i = 0; i < 5; i++) {
      const timestamp = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
      const nodeId = randomUUID();

      const node: TemporalEventNode = {
        nodeId,
        timestamp: timestamp.toISOString(),
        category: categories[i],
        title: this.getCategoryTitle(categories[i]),
        description: this.getCategoryDescription(categories[i]),
        relatedAnalysisJobIds: dto.jobIds.slice(0, Math.ceil((i + 1) / 5 * dto.jobIds.length)),
        metrics: this.generateDummyMetrics(i),
        conflictFlag: i === 2, // 第3个时间点设置冲突标记
        conflictWith: i === 2 ? { nodeId: "node-1", previousStatement: "初始声明", currentStatement: "更新声明", contradiction: "信息对比" } : undefined,
        newEvidence: i > 0 ? `新证据 ${i}` : undefined,
        evidenceImpact: i % 2 === 0 ? "SUPPORTS_NARRATIVE" : "CONTRADICTS_NARRATIVE",
      };

      record.timelineNodes.set(nodeId, node);
    }

    this.logger.log(`Generated ${record.timelineNodes.size} timeline nodes for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  /**
   * 步骤2: 构建公信力雷达图时间序列
   */
  private async buildCredibilityRadarSeries(record: TemporalAnalysisJobRecord, dto: SubmitTemporalAnalysisDto): Promise<void> {
    if (!record.result) {
      record.result = this.initializeResult(dto);
    }

    const radars: CredibilityRadar[] = [];
    const nodes = Array.from(record.timelineNodes.values()).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const radar: CredibilityRadar = {
        timestamp: node.timestamp,
        dimensions: {
          factuality: node.metrics.factuality,
          evidence: node.metrics.evidence,
          sourceTransparency: this.transparencyToScore(node.metrics.sourceTransparency),
          emotionIntensity: this.emotionToScore(node.metrics.emotionIntensity),
          logicalCoherence: node.metrics.logicalCoherence,
        },
      };
      radars.push(radar);
    }

    record.result.credibilityRadars = radars;

    this.logger.log(`Built credibility radar series with ${radars.length} data points for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤3: 检测叙事变化和冲突
   */
  private async detectNarrativeShifts(record: TemporalAnalysisJobRecord): Promise<void> {
    if (!record.result) return;

    const nodes = Array.from(record.timelineNodes.values()).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    if (nodes.length > 0) {
      record.result.narrativeEvolution = {
        initialNarrative: nodes[0].description,
        currentNarrative: nodes[nodes.length - 1].description,
        majorShifts: [
          {
            timestamp: nodes[2]?.timestamp || new Date().toISOString(),
            from: "初始论述",
            to: "修正论述",
            catalyst: "新证据出现",
            severity: 7,
          },
        ],
      };
    }

    this.logger.log(`Detected narrative shifts for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤4: 生成反转预警
   */
  private async generateReversalWarnings(record: TemporalAnalysisJobRecord): Promise<void> {
    if (!record.result) return;

    const reversalWarnings = [];
    const radars = record.result.credibilityRadars;

    if (radars.length > 1) {
      for (let i = 1; i < radars.length; i++) {
        const previous = radars[i - 1];
        const current = radars[i];
        const previousScore = Object.values(previous.dimensions).reduce((a, b) => a + b) / 5;
        const currentScore = Object.values(current.dimensions).reduce((a, b) => a + b) / 5;
        const shift = currentScore - previousScore;

        if (Math.abs(shift) > 2) {
          reversalWarnings.push({
            nodeId: `node-${i}`,
            previousCredibility: Math.round(previousScore),
            currentCredibility: Math.round(currentScore),
            shift: Math.round(shift),
            severityFlag: shift < -3 ? "RED" : shift < -1 ? "YELLOW" : "GREEN",
          });
        }
      }
    }

    record.result.reversalWarnings = reversalWarnings;

    this.logger.log(`Generated ${reversalWarnings.length} reversal warnings for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤5: 计算总体趋势
   */
  private async analyzeOverallTrend(record: TemporalAnalysisJobRecord): Promise<void> {
    if (!record.result) return;

    const radars = record.result.credibilityRadars;
    if (radars.length < 2) {
      record.result.overallTrend = "STABLE";
      record.result.volatilityIndex = 2;
      return;
    }

    const scores = radars.map((r) => Object.values(r.dimensions).reduce((a, b) => a + b) / 5);
    const changes = scores.slice(1).map((s, i) => s - scores[i]);
    const volatility = Math.sqrt(changes.reduce((a, b) => a + b * b, 0) / changes.length);

    let trend: "IMPROVING" | "DEGRADING" | "VOLATILE" | "STABLE" = "STABLE";
    if (volatility > 3) {
      trend = "VOLATILE";
    } else if (changes[changes.length - 1] > 1) {
      trend = "IMPROVING";
    } else if (changes[changes.length - 1] < -1) {
      trend = "DEGRADING";
    }

    record.result.overallTrend = trend;
    record.result.volatilityIndex = Math.min(10, volatility);

    this.logger.log(`Analyzed overall trend: ${trend} with volatility index ${record.result.volatilityIndex}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  // ============================================
  // 辅助方法
  // ============================================

  /**
   * 获取分类标题
   */
  private getCategoryTitle(category: TemporalEventCategory): string {
    const titles: Record<TemporalEventCategory, string> = {
      INITIAL_REPORT: "初始报道",
      NEW_EVIDENCE: "新证据发布",
      STATEMENT_RELEASED: "声明发布",
      FACT_CHECK: "事实核查",
      NARRATIVE_SHIFT: "叙事转变",
      CORRECTION: "更正声明",
    };
    return titles[category];
  }

  /**
   * 获取分类描述
   */
  private getCategoryDescription(category: TemporalEventCategory): string {
    const descriptions: Record<TemporalEventCategory, string> = {
      INITIAL_REPORT: "事件的初始报道发布",
      NEW_EVIDENCE: "发现了关键新证据",
      STATEMENT_RELEASED: "相关方发布官方声明",
      FACT_CHECK: "独立事实核查机构公布结果",
      NARRATIVE_SHIFT: "主流叙事发生重大转变",
      CORRECTION: "发布更正或补充信息",
    };
    return descriptions[category];
  }

  /**
   * 生成虚拟指标
   */
  private generateDummyMetrics(
    index: number
  ): {
    factuality: number;
    evidence: number;
    sourceTransparency: SourceTransparencyLevel;
    emotionIntensity: EmotionLevel;
    logicalCoherence: number;
  } {
    return {
      factuality: Math.max(3, 8 - index),
      evidence: Math.max(2, 7 - index),
      sourceTransparency: index < 2 ? "HIGH" : index < 4 ? "MEDIUM" : "LOW",
      emotionIntensity: index < 2 ? "LOW" : "MEDIUM",
      logicalCoherence: Math.max(4, 9 - index),
    };
  }

  /**
   * 透明度转换为评分
   */
  private transparencyToScore(level: SourceTransparencyLevel): number {
    const scores: Record<SourceTransparencyLevel, number> = {
      HIGH: 9,
      MEDIUM: 6,
      LOW: 3,
    };
    return scores[level];
  }

  /**
   * 情绪转换为评分
   */
  private emotionToScore(level: EmotionLevel): number {
    const scores: Record<EmotionLevel, number> = {
      HIGH: 3,
      MEDIUM: 6,
      LOW: 9,
    };
    return scores[level];
  }

  /**
   * 初始化结果对象
   */
  private initializeResult(dto: SubmitTemporalAnalysisDto): TemporalNarrativeEvolutionResult {
    return {
      jobId: randomUUID(),
      eventId: dto.eventId,
      eventSignature: dto.eventSignature,
      nodes: [],
      credibilityRadars: [],
      narrativeEvolution: {
        initialNarrative: "",
        currentNarrative: "",
        majorShifts: [],
      },
      reversalWarnings: [],
      overallTrend: "STABLE",
      volatilityIndex: 0,
      completedAt: new Date().toISOString(),
    };
  }
}

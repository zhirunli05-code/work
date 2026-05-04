import { Injectable, Logger } from "@nestjs/common";
import { randomUUID } from "crypto";

import type {
  CrowdEthicsGameResult,
  BlindTestChallenge,
  ConsensusDeviation,
  CommunityDebate,
} from "@spiders/shared";
import type {
  SubmitBlindTestDto,
  BlindTestVoteDto,
  SubmitDebateArgumentDto,
} from "../dto/crowd-ethics/submit-blind-test.dto";

type CrowdGameJobRecord = {
  jobId: string;
  userId: number;
  createdAt: Date;
  status: "PENDING" | "RUNNING" | "DONE" | "ERROR";
  result?: CrowdEthicsGameResult;
  errorMessage?: string;
  challenges: Map<string, BlindTestChallenge>;
  userVotes: Map<string, BlindTestVoteDto>;
  debates: Map<string, CommunityDebate>;
};

@Injectable()
export class CrowdEthicsService {
  private readonly logger = new Logger(CrowdEthicsService.name);
  private readonly jobs = new Map<string, CrowdGameJobRecord>();
  private readonly challenges = new Map<string, BlindTestChallenge>();
  private readonly debates = new Map<string, CommunityDebate>();

  /**
   * 提交众测盲测任务
   * 系统创建多个盲测挑战，用户进行评分，AI评分后进行对比
   */
  submitBlindTestGame(userId: number, dto: SubmitBlindTestDto): { jobId: string } {
    const jobId = randomUUID();

    const record: CrowdGameJobRecord = {
      jobId,
      userId,
      createdAt: new Date(),
      status: "RUNNING",
      challenges: new Map(),
      userVotes: new Map(),
      debates: new Map(),
    };

    this.jobs.set(jobId, record);

    // 异步运行天众测管道
    void this.runCrowdGamePipeline(record, dto);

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
   * 获取单个挑战详情
   */
  getChallenge(challengeId: string) {
    return this.challenges.get(challengeId);
  }

  /**
   * 提交盲测投票
   */
  submitBlindTestVote(dto: BlindTestVoteDto): { ok: boolean; debateTriggered?: boolean } {
    const challenge = this.challenges.get(dto.challengeId);
    if (!challenge) {
      throw new Error("挑战不存在");
    }

    // 模拟投票处理
    challenge.userEvaluation = {
      stanceBias: dto.stanceBias,
      factualityScore0to10: dto.factualityScore0to10,
      emotionIntensity: dto.emotionIntensity,
      assessmentTime: Math.floor(Math.random() * 60000) + 5000, // 5-65秒
      userNotes: dto.notes,
    };

    // 虚拟揭露
    challenge.phase = "REVEAL";
    challenge.revealedAnalysis = {
      aiStanceBias: "NEUTRAL",
      aiFactualityScore0to10: 7,
      aiEmotionIntensity: "MEDIUM",
      actualSource: "示例媒体",
    };

    // 检查是否需要触发社区大辩论
    const debateTrigger = this.checkForDebateTrigger(challenge);

    if (debateTrigger) {
      const debate = this.createDebate(challenge);
      this.debates.set(debate.id, debate);
    }

    return { ok: true, debateTriggered: debateTrigger };
  }

  /**
   * 提交社区辩论意见
   */
  submitDebateArgument(userId: number, dto: SubmitDebateArgumentDto): { ok: boolean } {
    const debate = this.debates.get(dto.debateId);
    if (!debate) {
      throw new Error("辩论不存在");
    }

    debate.argumentsCount++;
    debate.participantCount++;

    this.logger.log(`User ${userId} submitted argument to debate ${dto.debateId}`);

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
   * 核心众测游戏管道
   */
  private async runCrowdGamePipeline(record: CrowdGameJobRecord, dto: SubmitBlindTestDto) {
    try {
      // 步骤1: 生成多个盲测挑战
      await this.generateBlindChallenges(record, dto);

      // 步骤2: 模拟用户评分和AI评分对比
      await this.simulateEvaluations(record);

      // 步骤3: 分析共识偏差
      await this.analyzeConsensusDeviation(record);

      // 步骤4: 生成研究洞见
      await this.generateResearchInsights(record);

      record.status = "DONE";
      this.logger.log(`Crowd Ethics game job ${record.jobId} completed`);
    } catch (error) {
      record.status = "ERROR";
      record.errorMessage = error instanceof Error ? error.message : "未知错误";
      this.logger.error(`Crowd Ethics pipeline failed for job ${record.jobId}:`, error);
    }
  }

  /**
   * 步骤1: 生成盲测挑战
   */
  private async generateBlindChallenges(record: CrowdGameJobRecord, dto: SubmitBlindTestDto): Promise<void> {
    const challengeCount = dto.numberOfChallenges || 5;

    for (let i = 0; i < challengeCount; i++) {
      const challenge: BlindTestChallenge = {
        id: randomUUID(),
        phase: "EVALUATION",
        textSnapshot: `${dto.textSnapshot} (示例 ${i + 1})`,
        sourceHidden: true,
        createdAt: new Date().toISOString(),
      };

      record.challenges.set(challenge.id, challenge);
      this.challenges.set(challenge.id, challenge);
    }

    this.logger.log(`Generated ${challengeCount} blind test challenges for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤2: 模拟评估和比对
   */
  private async simulateEvaluations(record: CrowdGameJobRecord): Promise<void> {
    // 虚拟用户的平均评分
    const userAverageScores = {
      factuality: 6.5,
      emotionIntensity: 1.5,
      stanceBias: "LEFT" as const,
    };

    // 虚拟AI评分
    const aiScores = {
      factuality: 7.0,
      emotionIntensity: 0.5,
      stanceBias: "NEUTRAL" as const,
    };

    this.logger.log(`Simulated evaluations for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  /**
   * 步骤3: 分析共识偏差
   */
  private async analyzeConsensusDeviation(record: CrowdGameJobRecord): Promise<void> {
    const consensusDeviations: ConsensusDeviation[] = [
      {
        dimension: "factuality",
        userAverage: 6.5,
        aiScore: 7.0,
        absDifference: 0.5,
        percentageOfUsers: 65,
        debateTrigger: false,
      },
      {
        dimension: "emotion",
        userAverage: 2.0,
        aiScore: 0.5,
        absDifference: 1.5,
        percentageOfUsers: 45,
        debateTrigger: true,
      },
    ];

    this.logger.log(`Analyzed consensus deviations for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  /**
   * 步骤4: 生成研究洞见
   */
  private async generateResearchInsights(record: CrowdGameJobRecord): Promise<void> {
    const gameResult: CrowdEthicsGameResult = {
      jobId: record.jobId,
      challenges: Array.from(record.challenges.values()),
      userPerformance: {
        totalChallenges: record.challenges.size,
        correctEvaluations: Math.floor((record.challenges.size * 0.7) / 1),
        accuracyRate: 0.7,
        averageAssessmentTime: 30000,
      },
      consensusDeviations: [
        {
          dimension: "factuality",
          userAverage: 6.5,
          aiScore: 7.0,
          absDifference: 0.5,
          percentageOfUsers: 65,
          debateTrigger: false,
        },
      ],
      communityDebates: Array.from(record.debates.values()),
      researchInsights: {
        groupDemographic: { education: "HIGHER_ED", language: "CHINESE" },
        biasPerceptionSensitivity: "MEDIUM",
        emotionalResponseTendency: "BALANCED",
      },
      completedAt: new Date().toISOString(),
    };

    record.result = gameResult;

    this.logger.log(`Generated research insights for job ${record.jobId}`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  /**
   * 检查是否需要触发社区大辩论
   */
  private checkForDebateTrigger(challenge: BlindTestChallenge): boolean {
    if (!challenge.userEvaluation || !challenge.revealedAnalysis) return false;

    const factualityDiff = Math.abs(
      challenge.userEvaluation.factualityScore0to10 - challenge.revealedAnalysis.aiFactualityScore0to10
    );

    // 分数差异超过2分或情绪判断完全相反时触发
    return factualityDiff > 2 || challenge.userEvaluation.emotionIntensity !== challenge.revealedAnalysis.aiEmotionIntensity;
  }

  /**
   * 创建社区辩论
   */
  private createDebate(challenge: BlindTestChallenge): CommunityDebate {
    return {
      id: randomUUID(),
      challengeId: challenge.id,
      status: "ACTIVE",
      consensusDeviation: {
        dimension: "factuality",
        userAverage: challenge.userEvaluation?.factualityScore0to10 || 0,
        aiScore: challenge.revealedAnalysis?.aiFactualityScore0to10 || 0,
        absDifference: Math.abs(
          (challenge.userEvaluation?.factualityScore0to10 || 0) -
            (challenge.revealedAnalysis?.aiFactualityScore0to10 || 0)
        ),
        percentageOfUsers: 50,
        debateTrigger: true,
      },
      topic: `该文本的可信度评估`,
      description: `用户和AI在对该文本的真实性评估上存在较大分歧，欢迎参与讨论`,
      participantCount: 1,
      argumentsCount: 0,
      upvotesCount: 0,
      createdAt: new Date().toISOString(),
      startedAt: new Date().toISOString(),
    };
  }
}

import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";

import type {
  CrowdChallenge,
  CrowdChallengeStats,
  EmotionLevel,
  LeanBias,
} from "@spiders/shared";
import type { CrowdNextChallengeDto } from "../dto/crowd/next-crowd-challenge.dto";
import type { CrowdVoteDto } from "../dto/crowd/crowd-vote.dto";

type JobStatus = "PENDING" | "RUNNING" | "DONE";

type VoterKey = string;

type StoredChallenge = {
  challenge: CrowdChallenge;
  votesByVoterKey: Map<VoterKey, VoteLabels>;
};

type VoteLabels = {
  stanceBias: LeanBias;
  factualityScore0to10: number;
  emotionIntensity: EmotionLevel;
  interestBiasQualitative?: string | null;
};

function pick<T>(arr: readonly T[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function emotionValues(): EmotionLevel[] {
  return ["HIGH", "MEDIUM", "LOW"];
}

function leanValues(): LeanBias[] {
  return ["LEFT", "NEUTRAL", "RIGHT"];
}

@Injectable()
export class CrowdService {
  private readonly challenges = new Map<string, StoredChallenge>();

  nextChallenge(dto: CrowdNextChallengeDto): { challenge: CrowdChallenge } {
    const id = randomUUID();

    const aiScores = {
      stanceBias: pick(this.leanValues()),
      factualityScore0to10: Math.floor(Math.random() * 11),
      emotionIntensity: pick(this.emotionValues()),
    };

    const textSnapshot =
      "（占位：盲测文本快照）请根据给定文本判断其立场偏向、事实真实性与情感强度。";

    const challenge: CrowdChallenge = {
      id,
      challengeType: "ethics",
      hiddenSource: true,
      textSnapshot,
      evidenceParagraphSource: {
        sourceJobId: null,
        paragraphSpan: { startChar: 0, endChar: Math.min(40, textSnapshot.length) },
      },
      aiScores,
      createdAt: new Date().toISOString(),
    };

    this.challenges.set(id, { challenge, votesByVoterKey: new Map() });
    return { challenge };
  }

  vote(challengeId: string, voterKey: string, dto: CrowdVoteDto) {
    const stored = this.challenges.get(challengeId);
    if (!stored) return { ok: false };

    stored.votesByVoterKey.set(voterKey, dto.labels);
    return { ok: true };
  }

  stats(challengeId: string): CrowdChallengeStats | null {
    const stored = this.challenges.get(challengeId);
    if (!stored) return null;

    const votes = [...stored.votesByVoterKey.values()];
    const total = votes.length || 0;

    const stanceCounts = { LEFT: 0, NEUTRAL: 0, RIGHT: 0 } as Record<"LEFT" | "NEUTRAL" | "RIGHT", number>;
    const emotionCounts = { HIGH: 0, MEDIUM: 0, LOW: 0 } as Record<"HIGH" | "MEDIUM" | "LOW", number>;
    let factualitySum = 0;

    for (const v of votes) {
      stanceCounts[v.stanceBias] += 1;
      emotionCounts[v.emotionIntensity] += 1;
      factualitySum += v.factualityScore0to10;
    }

    const factualityAvg = total ? factualitySum / total : 0;
    const emotionMismatchRate = total
      ? votes.filter((v) => v.emotionIntensity !== stored.challenge.aiScores.emotionIntensity).length / total
      : 0;

    const factualityAbsDiff = Math.abs(factualityAvg - stored.challenge.aiScores.factualityScore0to10);
    const shouldTriggerDebate = total >= 20 && factualityAbsDiff >= 3;

    return {
      challengeId,
      aiScores: stored.challenge.aiScores,
      userAverages: {
        stanceBiasDistribution: stanceCounts,
        factualityAvg,
        emotionDistribution: emotionCounts,
      },
      delta: {
        factualityAbsDiff,
        emotionMismatchRate,
      },
      shouldTriggerDebate,
    };
  }

  private leanValues() {
    return ["LEFT", "NEUTRAL", "RIGHT"] as const;
  }

  private emotionValues() {
    return ["HIGH", "MEDIUM", "LOW"] as const;
  }
}


import type {
  AnnotationDimension,
  CrowdChallengeType,
  EmotionLevel,
  LeanBias,
  LogicalFallacyType,
  JobStatus,
  PrimaryAnnotationType,
  PerspectivePreset,
  SourceTransparencyLevel,
  TimelineConflictFlag,
  AnalysisStep,
  TruthLabTaskStep,
  TruthLabHighlightType,
  BiasMirrorAlignment,
  DocumentCoreference,
  PerspectiveShiftMetric,
  BlindTestPhase,
  CommunityDebateStatus,
  TemporalEventCategory,
  CredibilityRadarDimension
} from "./enums";

// NOTE:
// This file defines a shared "contract" between Next.js frontend and NestJS backend.
// Keep it backward-compatible; prefer additive changes.

export type ISODateTimeString = string;

export type ErrorCode =
  | "AUTH_INVALID_TOKEN"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export interface ErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface LoginResponse {
  token: string;
  user: { id: number; email: string; createdAt: ISODateTimeString };
}

export interface AuthUserMeResponse {
  id: number;
  email: string;
  createdAt: ISODateTimeString;
}

export interface SubmitAnalysisJobRequest {
  inputType: "url" | "text";
  url?: string | null;
  text?: string | null;
  options: { mode: "TRUTH_LAB"; emitPartials?: boolean };
}

export interface SubmitAnalysisJobResponse {
  jobId: string;
}

export interface JobStatusResponse<T> {
  jobId: string;
  status: JobStatus;
  result?: T;
}

export interface RenderingParagraph {
  id: string;
  text: string;
  startChar: number;
  endChar: number;
}

export interface RenderingSentence {
  id: string;
  text: string;
  startChar: number;
  endChar: number;
  paragraphId: string;
}

export interface RenderingModel {
  // Currently we build it from cleanedText to keep char offsets stable.
  cleanedText: string;
  paragraphs: RenderingParagraph[];
  sentences: RenderingSentence[];
}

export interface LogicalFallacy {
  type: LogicalFallacyType | "OTHER";
  evidence: string;
  severity: number;
}

export interface AnnotationEvidenceRef {
  title: string;
  url: string;
  matchExcerpt: string;
}

export interface Annotation {
  id: string;
  // Primary type classification (allows cross-dimension impact via `dimensions`)
  type: PrimaryAnnotationType;
  severity: number;
  dimensions: AnnotationDimension[];
  explanation: string;
  startChar: number;
  endChar: number;
  quote?: string | null;
  evidenceRefs?: AnnotationEvidenceRef[];
}

export interface ScoresModel {
  factuality: { score0to10: number; rationale: string };
  emotion: { level: EmotionLevel; rationale: string };
  stance: {
    lean: LeanBias;
    interestBiasQualitative?: { isPresent: boolean; label: string | null; rationale: string };
  };
  logicalFallacies: LogicalFallacy[];
  sourceTransparency: { level: SourceTransparencyLevel; rationale: string };
}

export interface EvidenceParagraph {
  startChar: number;
  endChar: number;
  text: string;
  hasEvidence: boolean;
}

export interface ExtractionClaim {
  claimId: string;
  claimText: string;
  startChar: number;
  endChar: number;
  verified: boolean;
}

export interface AnalysisExtractionModel {
  claims: ExtractionClaim[];
  entities: string[];
}

export interface StepPreviewItem {
  step: AnalysisStep;
  status: "done" | "running" | "pending";
  message: string;
}

export interface AnalysisAuditModel {
  authorityDomainsUsed: string[];
  ragRetrievedCount: number;
}

export interface AnalysisResult {
  jobId: string;
  input: { inputType: "url" | "text"; url?: string | null; text?: string | null };
  event: { eventId: string | null; canonicalEventSignature: string };

  rendering: RenderingModel;
  scores: ScoresModel;

  evidenceParagraphs: EvidenceParagraph[];
  annotations: Annotation[];
  extraction: AnalysisExtractionModel;

  stepPreview: StepPreviewItem[];
  audit: AnalysisAuditModel;
}

export interface CrowdChallenge {
  id: string;
  challengeType: CrowdChallengeType;
  hiddenSource: true;
  textSnapshot: string;
  evidenceParagraphSource: {
    sourceJobId: string | null;
    paragraphSpan: { startChar: number; endChar: number };
  };
  aiScores: {
    stanceBias: LeanBias;
    factualityScore0to10: number;
    emotionIntensity: EmotionLevel;
  };
  createdAt: ISODateTimeString;
}

export interface CrowdVoteLabels {
  labels: {
    stanceBias: LeanBias;
    factualityScore0to10: number;
    emotionIntensity: EmotionLevel;
    interestBiasQualitative?: string | null;
  };
  notes?: string | null;
}

export interface CrowdChallengeStats {
  challengeId: string;
  aiScores: CrowdChallenge["aiScores"];
  userAverages: {
    stanceBiasDistribution: Record<"LEFT" | "NEUTRAL" | "RIGHT", number>;
    factualityAvg: number;
    emotionDistribution: Record<"HIGH" | "MEDIUM" | "LOW", number>;
  };
  delta: {
    factualityAbsDiff: number;
    emotionMismatchRate: number;
  };
  shouldTriggerDebate: boolean;
}

export interface CredibilityMetrics {
  factualityScore0to10: number;
  evidenceCoverageScore0to10: number;
  sourceTransparencyLevel: SourceTransparencyLevel;
  emotionLoadLevel: EmotionLevel;
  logicalFallacyRisk0to10: number;
}

export interface TimelineNode {
  timestamp: ISODateTimeString;
  metrics: CredibilityMetrics;
  conflictFlag: TimelineConflictFlag;
  relatedAnalysisJobIds: string[];
}

export interface TimelineResponse {
  eventId: string;
  nodes: TimelineNode[];
}

export interface RewriteResult {
  jobId: string;
  source: { text: string };
  options: { biasStripLevel: number; perspectivePreset: PerspectivePreset };
  rewriteText: string;
  diff: {
    deletedSpans: { startChar: number; endChar: number; text?: string | null; reason?: string | null }[];
  };
  biasShiftSummary: {
    removedEmotion: boolean;
    removedAttribution: boolean;
    keptCoreFacts: boolean;
    rationale: string;
  };
}

export interface AnalysisStatusSocketPayload {
  jobId: string;
  step:
    | "FETCH"
    | "PARSE"
    | "EXTRACT"
    | "RAG_VERIFY"
    | "FALLACY_ANALYZE"
    | "SCORE"
    | "ANNOTATE"
    | "DONE";
  status: "RUNNING" | "DONE" | "ERROR";
  message: string;
  progress: number;
}

export interface AnalysisSocketDonePayload {
  jobId: string;
  result: AnalysisResult | unknown;
}

export interface SubmitCompareJobsRequest {
  left: { inputType: "url" | "text"; url?: string | null; text?: string | null; label: string };
  right: { inputType: "url" | "text"; url?: string | null; text?: string | null; label: string };
  options: { mode: "BIAS_MIRROR"; emitPartials?: boolean };
}

export interface ComparisonResult {
  jobId: string;
  event: { eventId: string | null; canonicalEventSignature: string };
  left: { label: string; rendering: RenderingModel; eventFrames: unknown[] };
  right: { label: string; rendering: RenderingModel; eventFrames: unknown[] };
  venn: {
    consensusFacts: unknown[];
    leftOnlyBias: unknown[];
    rightOnlyBias: unknown[];
  };
  comparisonSummary: { agreementRatio: number; disagreementRatio: number; rationale: string };
}

export interface SubmitRewriteJobsRequest {
  source: { inputType: "text"; text: string };
  options: {
    mode: "PERSPECTIVE_SWITCHER";
    biasStripLevel: number;
    perspectivePreset: PerspectivePreset;
    customPerspectivePrompt?: string | null;
  };
}

// ============================================
// 1. 真相实验室 (Truth Lab: Real-time URL Sandbox)
// ============================================

export interface TruthLabHighlight {
  id: string;
  type: TruthLabHighlightType;
  startChar: number;
  endChar: number;
  quote: string;
  explanation: string;
  severity: number; // 0-10: 标识问题的严重程度
}

export interface TruthLabProcessStatus {
  step: TruthLabTaskStep;
  status: "RUNNING" | "DONE" | "ERROR";
  message: string;
  progress: number; // 0-100
  startTime: ISODateTimeString;
  endTime?: ISODateTimeString;
  errorDetails?: string;
}

export interface TruthLabResult {
  jobId: string;
  input: { inputType: "url" | "text"; url?: string; text?: string };
  
  // 核心分析结果
  scores: ScoresModel;
  annotations: Annotation[];
  highlights: TruthLabHighlight[];
  extraction: AnalysisExtractionModel;
  
  // 实时反馈信息
  processSteps: TruthLabProcessStatus[];
  estimatedTimeRemaining?: number; // 毫秒
  
  completedAt: ISODateTimeString;
}

export interface SubmitTruthLabRequest {
  inputType: "url" | "text";
  url?: string;
  text?: string;
  emitPartials?: boolean;
}

export interface TruthLabStatusUpdate {
  jobId: string;
  currentStep: TruthLabTaskStep;
  progress: number;
  message: string;
}

// ============================================
// 2. 偏见对照镜 (Bias Mirror: Side-by-Side Comparison)
// ============================================

export interface AlignedParagraphPair {
  leftParagraphId: string;
  rightParagraphId: string;
  alignment: BiasMirrorAlignment;
  alignmentScore: number; // 0-1
  topic: string;
  leftText: string;
  rightText: string;
  consensusRatio: number;
  differenceReason: string;
}

export interface BiasMirrorVennData {
  consensusFacts: {
    fact: string;
    leftEvidence: string;
    rightEvidence: string;
    sharedCertainty: number;
  }[];
  leftOnlyBias: {
    claim: string;
    type: "EMOTIONAL_SLANT" | "OMISSION" | "INTERPRETATION";
    rationale: string;
  }[];
  rightOnlyBias: {
    claim: string;
    type: "EMOTIONAL_SLANT" | "OMISSION" | "INTERPRETATION";
    rationale: string;
  }[];
}

export interface BiasMirrorResult {
  jobId: string;
  event: { eventId: string; canonicalEventSignature: string };
  
  left: {
    label: string;
    source: { inputType: "url" | "text"; url?: string; text?: string };
    rendering: RenderingModel;
    scores: ScoresModel;
    annotations: Annotation[];
  };
  
  right: {
    label: string;
    source: { inputType: "url" | "text"; url?: string; text?: string };
    rendering: RenderingModel;
    scores: ScoresModel;
    annotations: Annotation[];
  };
  
  // 跨文档核心指代消解结果
  alignedParagraphs: AlignedParagraphPair[];
  
  // Venn图数据
  venn: BiasMirrorVennData;
  
  // 总结信息
  comparisonSummary: {
    agreementRatio: number;
    disagreementRatio: number;
    neutralDifferenceRatio: number;
    rationale: string;
    keyConflicts: string[];
  };
  
  completedAt: ISODateTimeString;
}

export interface SubmitBiasMirrorRequest {
  left: { inputType: "url" | "text"; url?: string; text?: string; label: string };
  right: { inputType: "url" | "text"; url?: string; text?: string; label: string };
  emitPartials?: boolean;
}

// ============================================
// 3. 立场转换器 (Perspective Switcher: AI Rewrite)
// ============================================

export interface PerspectiveRewriteMetrics {
  dimension: PerspectiveShiftMetric;
  originalText: string;
  rewrittenText: string;
  changesApplied: number;
  explanation: string;
}

export interface PerspectiveVariant {
  preset: PerspectivePreset;
  rewrittenText: string;
  metrics: PerspectiveRewriteMetrics[];
  summary: {
    emotionalTone: "客观" | "略带情绪" | "强烈煽动";
    narrativePerspective: string;
    keyChanges: string[];
  };
}

export interface PerspectiveSwitcherResult {
  jobId: string;
  sourceText: string;
  
  // 中立化滑块结果 (原始 -> 极致客观)
  neutralizationSpectrum: {
    original: { text: string; tone: string };
    neutral: { text: string; tone: "客观" };
    metrics: {
      adjectiveCount: { before: number; after: number };
      emotionalLanguageCount: { before: number; after: number };
      attributionClarity: number; // 0-1
    };
  };
  
  // 角色扮演版本
  perspectives: PerspectiveVariant[];
  
  // 差异对比
  diff: {
    deletedSpans: { startChar: number; endChar: number; text: string; reason: string }[];
    addedSpans: { startChar: number; endChar: number; text: string; reason: string }[];
  };
  
  biasShiftSummary: {
    removedEmotion: boolean;
    removedAttribution: boolean;
    keptCoreFacts: boolean;
    narrativeShift: string;
    rationale: string;
  };
  
  completedAt: ISODateTimeString;
}

export interface SubmitPerspectiveSwitcherRequest {
  sourceText: string;
  biasStripLevel: number; // 0-10: 0=保留原样, 10=完全中立化
  perspectivePresets: PerspectivePreset[];
  customPerspectivePrompt?: string;
}

// ============================================
// 4. 全民预警与人机博弈 (Crowdsourced Ethics & Human-AI Game)
// ============================================

export interface BlindTestChallenge {
  id: string;
  phase: BlindTestPhase;
  
  // 评估阶段
  textSnapshot: string;
  sourceHidden: true;
  sourceMetadata?: { source: string; date: string; author: string };
  
  // 用户评分前后的数据
  userEvaluation?: {
    stanceBias: LeanBias;
    factualityScore0to10: number;
    emotionIntensity: EmotionLevel;
    assessmentTime: number; // 毫秒
    userNotes?: string;
  };
  
  // 揭露后数据
  revealedAnalysis?: {
    aiStanceBias: LeanBias;
    aiFactualityScore0to10: number;
    aiEmotionIntensity: EmotionLevel;
    actualSource: string;
  };
  
  createdAt: ISODateTimeString;
  revealedAt?: ISODateTimeString;
}

export interface ConsensusDeviation {
  dimension: "factuality" | "emotion" | "stance";
  userAverage: number;
  aiScore: number;
  absDifference: number;
  percentageOfUsers: number; // 同意AI评分的用户百分比
  debateTrigger: boolean; // 偏差超过阈值时触发社区大辩论
}

export interface CommunityDebate {
  id: string;
  challengeId: string;
  status: CommunityDebateStatus;
  
  // 触发条件
  consensusDeviation: ConsensusDeviation;
  
  // 辩论内容
  topic: string;
  description: string;
  
  // 参与统计
  participantCount: number;
  argumentsCount: number;
  upvotesCount: number;
  
  // 时间戳
  createdAt: ISODateTimeString;
  startedAt?: ISODateTimeString;
  concludedAt?: ISODateTimeString;
  
  // 辩论结果
  conclusion?: {
    consensusReached: boolean;
    refinedAiScore?: number;
    communityInsight: string;
  };
}

export interface CrowdEthicsGameResult {
  jobId: string;
  
  // 盲测挑战集合
  challenges: BlindTestChallenge[];
  
  // 用户表现分析
  userPerformance: {
    totalChallenges: number;
    correctEvaluations: number;
    accuracyRate: number;
    averageAssessmentTime: number;
  };
  
  // 共识偏差分析
  consensusDeviations: ConsensusDeviation[];
  
  // 触发的社区辩论
  communityDebates: CommunityDebate[];
  
  // 社会研究数据
  researchInsights: {
    groupDemographic?: { age?: string; education?: string; language?: string };
    biasPerceptionSensitivity: "LOW" | "MEDIUM" | "HIGH";
    emotionalResponseTendency: "RATIONAL" | "BALANCED" | "EMOTIONAL";
  };
  
  completedAt: ISODateTimeString;
}

export interface SubmitBlindTestChallengeRequest {
  textSnapshot: string;
  sourceJobId?: string;
  paragraphSpan?: { startChar: number; endChar: number };
  numberOfChallenges?: number; // 默认5
}

export interface BlindTestVoteRequest {
  challengeId: string;
  stanceBias: LeanBias;
  factualityScore0to10: number;
  emotionIntensity: EmotionLevel;
  notes?: string;
}

export interface SubmitCommunityDebateArgumentRequest {
  debateId: string;
  argument: string;
  position: "SUPPORTS_AI" | "CHALLENGES_AI" | "NEUTRAL";
  evidence?: string;
}

// ============================================
// 5. 舆论演化时间流 (Temporal Narrative Evolution)
// ============================================

export interface TemporalEventNode {
  nodeId: string;
  timestamp: ISODateTimeString;
  category: TemporalEventCategory;
  title: string;
  description: string;
  
  // 该时间点的内容分析
  relatedAnalysisJobIds: string[];
  metrics: {
    factuality: number; // 0-10
    evidence: number; // 0-10
    sourceTransparency: SourceTransparencyLevel;
    emotionIntensity: EmotionLevel;
    logicalCoherence: number; // 0-10
  };
  
  // 冲突检测
  conflictFlag: TimelineConflictFlag;
  conflictWith?: {
    nodeId: string;
    previousStatement: string;
    currentStatement: string;
    contradiction: string;
  };
  
  // 证据变化
  newEvidence?: string;
  evidenceImpact: "SUPPORTS_NARRATIVE" | "CONTRADICTS_NARRATIVE" | "NEUTRAL";
}

export interface CredibilityRadar {
  timestamp: ISODateTimeString;
  dimensions: {
    [key in CredibilityRadarDimension]: number; // 0-10
  };
}

export interface TemporalNarrativeEvolutionResult {
  jobId: string;
  eventId: string;
  eventSignature: string;
  
  // 时间线节点
  nodes: TemporalEventNode[];
  
  // 时间序列上的公信力雷达图数据
  credibilityRadars: CredibilityRadar[];
  
  // 整体演化趋势
  narrativeEvolution: {
    initialNarrative: string;
    currentNarrative: string;
    majorShifts: {
      timestamp: ISODateTimeString;
      from: string;
      to: string;
      catalyst: string;
      severity: number; // 0-10
    }[];
  };
  
  // 反转预警
  reversalWarnings: {
    nodeId: string;
    previousCredibility: number;
    currentCredibility: number;
    shift: number; // 负数表示信誉下降
    severityFlag: "RED" | "YELLOW" | "GREEN";
  }[];
  
  // 整体评估
  overallTrend: "IMPROVING" | "DEGRADING" | "VOLATILE" | "STABLE";
  volatilityIndex: number; // 0-10
  
  completedAt: ISODateTimeString;
}

export interface SubmitTemporalAnalysisRequest {
  eventId: string;
  eventSignature: string;
  jobIds: string[]; // 相关的分析任务ID
  timeRange?: { startDate: ISODateTimeString; endDate: ISODateTimeString };
}

export interface TimelineNodeUpdate {
  nodeId?: string;
  timestamp: ISODateTimeString;
  category: TemporalEventCategory;
  title: string;
  description: string;
  newEvidence?: string;
}

// ============================================
// 交互模块间的用户动线支持
// ============================================

export interface DashboardEventItem {
  eventId: string;
  eventSignature: string;
  title: string;
  description: string;
  
  // 来自舆论演化时间流
  temporalAnalysisId?: string;
  currentCredibilityScore: number;
  latestUpdate: ISODateTimeString;
  volatilityIndicator: "STABLE" | "UNFOLDING" | "REVERSED";
  
  // 热度指标
  communityEngagement: number; // 0-100
  debateCount: number;
  userAnalysesCount: number;
}

export interface UserJourney {
  userId: number;
  eventId: string;
  
  // 用户在5个模块中的进展
  stages: {
    dashboardView: ISODateTimeString;
    deepDiveComparison?: {
      analysisId: string;
      createdAt: ISODateTimeString;
    };
    truthLabTest?: {
      analysisId: string;
      createdAt: ISODateTimeString;
    };
    communityBattle?: {
      gameResultId: string;
      createdAt: ISODateTimeString;
    };
    perspectiveGeneration?: {
      analysisId: string;
      createdAt: ISODateTimeString;
    };
  };
  
  // 用户学习收获
  learningOutcome: {
    biasAwareness: number; // 0-100
    factCheckingSkill: number; // 0-100
    criticalThinking: number; // 0-100
  };
}


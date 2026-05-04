export type LeanBias = "LEFT" | "NEUTRAL" | "RIGHT";

export type EmotionLevel = "HIGH" | "MEDIUM" | "LOW";

export type SourceTransparencyLevel = "HIGH" | "MEDIUM" | "LOW";

export type AnalysisStep =
  | "FETCH"
  | "PARSE"
  | "EXTRACT"
  | "RAG_VERIFY"
  | "FALLACY_ANALYZE"
  | "SCORE"
  | "ANNOTATE"
  | "DONE";

export type JobStatus = "PENDING" | "RUNNING" | "DONE" | "ERROR";

export type SocketStepStatus = "RUNNING" | "DONE" | "ERROR";

export type LogicalFallacyType =
  | "STRAW_MAN"
  | "APPEAL_TO_AUTHORITY"
  | "FALSE_DILEMMA"
  | "SLIPPERY_SLOPE"
  | "AD_HOMINEM"
  | "POST_HOC"
  | "CIRCULAR_REASONING"
  | "CHERRY_PICKING"
  | "OTHER";

export type PrimaryAnnotationType =
  | "FACT_ERROR"
  | "FALLACY"
  | "EMOTIONAL_SPIN"
  | "SOURCE_MISMATCH"
  | "OTHER";

export type AnnotationDimension =
  | "factuality"
  | "emotion"
  | "stance"
  | "logicalFallacies"
  | "sourceTransparency";

export type RenderingMode = "TIPTAP";

export type InputType = "url" | "text";

export type CrowdChallengeType = "ethics";

export type EmotionalTone = "客观" | "略带情绪" | "强烈煽动";

export type PerspectivePreset =
  | "ORIGINAL"
  | "NEUTRAL_REPORTER"
  | "VICTIM"
  | "ECONOMIST"
  | "INVESTIGATOR"
  | "CUSTOM";

export type CrowdEmphasisType = "ethics";

export type TimelineConflictFlag = boolean;

// ============================================
// 5个核心功能模块的扩展类型
// ============================================

// 1. 真相实验室 (Truth Lab)
export type TruthLabTaskStep =
  | "FETCH_WEBPAGE"
  | "PARSE_CONTENT"
  | "EXTRACT_CLAIMS"
  | "VERIFY_AGAINST_SOURCES"
  | "DETECT_LOGICAL_FALLACIES"
  | "GENERATE_SCORES"
  | "CREATE_ANNOTATIONS"
  | "COMPLETE";

export type TruthLabHighlightType =
  | "LOGICAL_FALLACY"
  | "FACTUAL_ERROR"
  | "EMOTIONAL_LANGUAGE"
  | "UNSOURCED_CLAIM"
  | "CONTRADICTION"
  | "MISQUOTATION";

// 2. 偏见对照镜 (Bias Mirror)
export type BiasMirrorAlignment = "CONSENSUS" | "LEFT_ONLY" | "RIGHT_ONLY" | "CONFLICTING";

export type DocumentCoreference = {
  leftParagraphIndex: number;
  rightParagraphIndex: number;
  alignmentScore: number;
  topic: string;
};

// 3. 立场转换器 (Perspective Switcher)
export type PerspectiveShiftMetric =
  | "ADJECTIVE_REMOVAL"
  | "EMOTIONAL_LANGUAGE_REMOVAL"
  | "PASSIVE_TO_ACTIVE_VOICE"
  | "ATTRIBUTION_CLARITY"
  | "FACT_EXTRACTION";

// 4. 全民预警与人机博弈 (Crowdsourced Ethics & Human-AI Game)
export type BlindTestPhase = "EVALUATION" | "REVEAL" | "DEBRIEFING";

export type CommunityDebateStatus = "PENDING" | "ACTIVE" | "CONCLUDED" | "ARCHIVED";

// 5. 舆论演化时间流 (Temporal Narrative Evolution)
export type TemporalEventCategory =
  | "INITIAL_REPORT"
  | "NEW_EVIDENCE"
  | "STATEMENT_RELEASED"
  | "FACT_CHECK"
  | "NARRATIVE_SHIFT"
  | "CORRECTION";

export type CredibilityRadarDimension =
  | "factuality"
  | "evidence"
  | "sourceTransparency"
  | "emotionalNeutrality"
  | "logicalCoherence";


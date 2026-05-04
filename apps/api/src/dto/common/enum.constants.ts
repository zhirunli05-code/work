export const LeanBiasValues = ["LEFT", "NEUTRAL", "RIGHT"] as const;
export const EmotionLevelValues = ["HIGH", "MEDIUM", "LOW"] as const;
export const SourceTransparencyLevelValues = ["HIGH", "MEDIUM", "LOW"] as const;

export const AnalysisStepValues = [
  "FETCH",
  "PARSE",
  "EXTRACT",
  "RAG_VERIFY",
  "FALLACY_ANALYZE",
  "SCORE",
  "ANNOTATE",
  "DONE",
] as const;

export const PrimaryAnnotationTypeValues = [
  "FACT_ERROR",
  "FALLACY",
  "EMOTIONAL_SPIN",
  "SOURCE_MISMATCH",
  "OTHER",
] as const;

export const LogicalFallacyTypeValues = [
  "STRAW_MAN",
  "APPEAL_TO_AUTHORITY",
  "FALSE_DILEMMA",
  "SLIPPERY_SLOPE",
  "AD_HOMINEM",
  "POST_HOC",
  "CIRCULAR_REASONING",
  "CHERRY_PICKING",
  "OTHER",
] as const;

export const PerspectivePresetValues = [
  "ORIGINAL",
  "NEUTRAL_REPORTER",
  "VICTIM",
  "ECONOMIST",
  "INVESTIGATOR",
  "CUSTOM",
] as const;


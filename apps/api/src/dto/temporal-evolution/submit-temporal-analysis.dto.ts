import { IsNotEmpty, IsString, IsArray, IsOptional, IsDateString } from "class-validator";

export class SubmitTemporalAnalysisDto {
  @IsString()
  @IsNotEmpty()
  eventId: string;

  @IsString()
  @IsNotEmpty()
  eventSignature: string;

  @IsArray()
  @IsNotEmpty()
  jobIds: string[];

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class UpdateTimelineNodeDto {
  @IsOptional()
  @IsString()
  nodeId?: string;

  @IsString()
  @IsNotEmpty()
  @IsDateString()
  timestamp: string;

  @IsString()
  @IsNotEmpty()
  category:
    | "INITIAL_REPORT"
    | "NEW_EVIDENCE"
    | "STATEMENT_RELEASED"
    | "FACT_CHECK"
    | "NARRATIVE_SHIFT"
    | "CORRECTION";

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsOptional()
  @IsString()
  newEvidence?: string;
}

import { Type } from "class-transformer";
import {
  IsIn,
  Max,
  Min,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

class CrowdVoteLabelsDto {
  @IsIn(["LEFT", "NEUTRAL", "RIGHT"])
  stanceBias!: "LEFT" | "NEUTRAL" | "RIGHT";

  @IsNumber()
  @Min(0)
  @Max(10)
  // 0..10 is implied by UI; backend can still enforce strictness later.
  factualityScore0to10!: number;

  @IsIn(["HIGH", "MEDIUM", "LOW"])
  emotionIntensity!: "HIGH" | "MEDIUM" | "LOW";

  @IsOptional()
  @IsString()
  interestBiasQualitative?: string | null;
}

// Request DTO: POST /crowd/challenges/:challengeId/vote
export class CrowdVoteDto {
  @ValidateNested()
  @Type(() => CrowdVoteLabelsDto)
  labels!: CrowdVoteLabelsDto;

  @IsOptional()
  @IsString()
  notes?: string | null;
}


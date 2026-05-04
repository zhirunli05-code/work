import { IsNotEmpty, IsArray, IsOptional, IsNumber, IsString, Min, Max } from "class-validator";

export class SubmitBlindTestDto {
  @IsString()
  @IsNotEmpty()
  textSnapshot: string;

  @IsOptional()
  @IsString()
  sourceJobId?: string;

  @IsOptional()
  @IsNumber()
  numberOfChallenges?: number = 5;
}

export class BlindTestVoteDto {
  @IsString()
  @IsNotEmpty()
  challengeId: string;

  @IsString()
  stanceBias: "LEFT" | "NEUTRAL" | "RIGHT";

  @IsNumber()
  @Min(0)
  @Max(10)
  factualityScore0to10: number;

  @IsString()
  emotionIntensity: "HIGH" | "MEDIUM" | "LOW";

  @IsOptional()
  @IsString()
  notes?: string;
}

export class SubmitDebateArgumentDto {
  @IsString()
  @IsNotEmpty()
  debateId: string;

  @IsString()
  @IsNotEmpty()
  argument: string;

  @IsString()
  position: "SUPPORTS_AI" | "CHALLENGES_AI" | "NEUTRAL";

  @IsOptional()
  @IsString()
  evidence?: string;
}

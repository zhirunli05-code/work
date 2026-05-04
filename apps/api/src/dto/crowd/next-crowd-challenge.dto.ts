import { Type } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsNumber,
  Max,
  Min,
  ValidateNested,
} from "class-validator";

class CrowdNextChallengeOptionsDto {
  @IsBoolean()
  preferFromEvidenceParagraphs!: boolean;

  @IsNumber()
  @Min(1)
  @Max(5)
  maxEvidenceParagraphs!: number;
}

// Request DTO: POST /crowd/challenges/next
export class CrowdNextChallengeDto {
  @IsIn(["ethics"])
  challengeType!: "ethics";

  @ValidateNested()
  @Type(() => CrowdNextChallengeOptionsDto)
  options!: CrowdNextChallengeOptionsDto;
}


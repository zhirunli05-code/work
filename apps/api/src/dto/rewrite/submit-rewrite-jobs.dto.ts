import { Type } from "class-transformer";
import {
  Max,
  Min,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

class RewriteOptionsDto {
  @IsIn([
    "ORIGINAL",
    "NEUTRAL_REPORTER",
    "VICTIM",
    "ECONOMIST",
    "INVESTIGATOR",
    "CUSTOM",
  ])
  perspectivePreset!:
    | "ORIGINAL"
    | "NEUTRAL_REPORTER"
    | "VICTIM"
    | "ECONOMIST"
    | "INVESTIGATOR"
    | "CUSTOM";

  // 0.0..1.0
  @IsNumber()
  @Min(0)
  @Max(1)
  biasStripLevel!: number;

  @IsIn(["PERSPECTIVE_SWITCHER"])
  mode!: "PERSPECTIVE_SWITCHER";

  @IsOptional()
  @IsString()
  customPerspectivePrompt?: string | null;
}

class SourceDto {
  @IsIn(["text"])
  inputType!: "text";

  @IsNotEmpty()
  @IsString()
  text!: string;
}

export class SubmitRewriteJobsDto {
  @ValidateNested()
  @Type(() => SourceDto)
  source!: SourceDto;

  @ValidateNested()
  @Type(() => RewriteOptionsDto)
  options!: RewriteOptionsDto;
}


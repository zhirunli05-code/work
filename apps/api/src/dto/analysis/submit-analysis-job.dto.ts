import { Type } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
  ValidateNested,
} from "class-validator";

// (no additional enums needed here)

// Request DTO: POST /analysis/jobs
class SubmitAnalysisOptionsDto {
  @IsIn(["TRUTH_LAB"])
  mode!: "TRUTH_LAB";

  @IsOptional()
  @IsBoolean()
  emitPartials?: boolean;
}

export class SubmitAnalysisJobDto {
  @IsIn(["url", "text"])
  inputType!: "url" | "text";

  @ValidateIf((o) => o.inputType === "url")
  @IsNotEmpty()
  @IsString()
  url?: string;

  @ValidateIf((o) => o.inputType === "text")
  @IsNotEmpty()
  @IsString()
  text?: string;

  @ValidateNested()
  @Type(() => SubmitAnalysisOptionsDto)
  options!: SubmitAnalysisOptionsDto;
}


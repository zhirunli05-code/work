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

class SubmitCompareInputWithLabelDto {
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

  @IsString()
  @IsNotEmpty()
  label!: string;
}

class SubmitCompareOptionsDto {
  @IsIn(["BIAS_MIRROR"])
  mode!: "BIAS_MIRROR";

  @IsOptional()
  @IsBoolean()
  emitPartials?: boolean;
}

// Request DTO: POST /compare/jobs
export class SubmitCompareJobsDto {
  @ValidateNested()
  @Type(() => SubmitCompareInputWithLabelDto)
  left!: SubmitCompareInputWithLabelDto;

  @ValidateNested()
  @Type(() => SubmitCompareInputWithLabelDto)
  right!: SubmitCompareInputWithLabelDto;

  @ValidateNested()
  @Type(() => SubmitCompareOptionsDto)
  options!: SubmitCompareOptionsDto;
}


import { IsNotEmpty, IsNumber, IsOptional, IsString, IsArray, Min, Max } from "class-validator";
import type { PerspectivePreset } from "@spiders/shared";

export class SubmitPerspectiveSwitcherDto {
  @IsString()
  @IsNotEmpty()
  sourceText: string;

  @IsNumber()
  @Min(0)
  @Max(10)
  biasStripLevel: number = 5; // 0-10: 0=保留原样, 10=完全中立化

  @IsArray()
  @IsOptional()
  perspectivePresets?: PerspectivePreset[] = ["ORIGINAL", "NEUTRAL_REPORTER"];

  @IsString()
  @IsOptional()
  customPerspectivePrompt?: string;
}

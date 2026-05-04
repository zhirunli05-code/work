import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUrl } from "class-validator";
import type { InputType } from "@spiders/shared";

export class SubmitTruthLabDto {
  @IsEnum(["url", "text"])
  inputType: InputType;

  @IsOptional()
  @IsUrl()
  url?: string;

  @IsOptional()
  @IsString()
  text?: string;

  @IsOptional()
  emitPartials?: boolean = true;
}

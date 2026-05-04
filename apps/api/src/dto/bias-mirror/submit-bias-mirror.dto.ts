import { IsNotEmpty, IsOptional, IsString, IsUrl, ValidateNested } from "class-validator";
import type { InputType } from "@spiders/shared";

export class SourceInputDto {
  @IsString()
  label: string;

  @IsNotEmpty()
  inputType: InputType;

  @IsOptional()
  @IsUrl()
  url?: string;

  @IsOptional()
  @IsString()
  text?: string;
}

export class SubmitBiasMirrorDto {
  @ValidateNested()
  left: SourceInputDto;

  @ValidateNested()
  right: SourceInputDto;

  @IsOptional()
  emitPartials?: boolean = true;
}

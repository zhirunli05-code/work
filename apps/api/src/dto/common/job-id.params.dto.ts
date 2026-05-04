import { IsString } from "class-validator";

export class JobIdParamDto {
  @IsString()
  jobId!: string;
}


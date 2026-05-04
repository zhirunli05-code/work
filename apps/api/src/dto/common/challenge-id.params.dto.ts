import { IsString } from "class-validator";

export class ChallengeIdParamDto {
  @IsString()
  challengeId!: string;
}


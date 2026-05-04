import { IsString } from "class-validator";

export class EventIdParamDto {
  @IsString()
  eventId!: string;
}


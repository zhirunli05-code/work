import { Controller, Get, Param } from "@nestjs/common";

import type { TimelineResponse } from "@spiders/shared";

import { EventIdParamDto } from "../dto/common/event-id.params.dto";

@Controller()
export class TimelineController {
  @Get("events/:eventId/timeline")
  timeline(@Param() params: EventIdParamDto): TimelineResponse {
    return { eventId: params.eventId, nodes: [] };
  }
}


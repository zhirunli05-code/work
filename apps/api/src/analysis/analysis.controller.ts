import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";

import type { Request } from "express";

import type { SubmitAnalysisJobResponse } from "@spiders/shared";

import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SubmitAnalysisJobDto } from "../dto/analysis/submit-analysis-job.dto";
import { CursorPaginationQueryDto } from "../dto/common/pagination-query.dto";
import { JobIdParamDto } from "../dto/common/job-id.params.dto";
import { AnalysisService } from "./analysis.service";

@Controller("analysis")
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @UseGuards(JwtAuthGuard)
  @Post("jobs")
  submitAnalysis(
    @Req() req: Request & { user?: { sub: number; email: string } },
    @Body() dto: SubmitAnalysisJobDto,
  ): SubmitAnalysisJobResponse {
    if (!req.user) {
      throw new NotFoundException("missing user");
    }
    return this.analysisService.submitTruthLabJob(req.user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get("jobs/:jobId")
  getJob(
    @Req() req: Request & { user?: { sub: number; email: string } },
    @Param() params: JobIdParamDto,
  ) {
    if (!req.user) throw new NotFoundException("missing user");
    const job = this.analysisService.getJob(params.jobId, req.user.sub);
    if (!job) throw new NotFoundException("job not found");
    return job;
  }

  @UseGuards(JwtAuthGuard)
  @Get("history")
  history(
    @Req() req: Request & { user?: { sub: number; email: string } },
    @Query() query: CursorPaginationQueryDto,
  ) {
    if (!req.user) throw new NotFoundException("missing user");
    return this.analysisService.historyForUser(req.user.sub, query.cursor, query.limit);
  }
}


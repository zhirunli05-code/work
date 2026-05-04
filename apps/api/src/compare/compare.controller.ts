import { Controller, Get, NotFoundException, Param, Post, Req, UseGuards, Body } from "@nestjs/common";
import type { Request } from "express";

import type { JobStatusResponse } from "@spiders/shared";

import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SubmitCompareJobsDto } from "../dto/compare/submit-compare-jobs.dto";
import { JobIdParamDto } from "../dto/common/job-id.params.dto";
import { CompareService } from "./compare.service";

import type { ComparisonResult } from "@spiders/shared";

@Controller("compare")
export class CompareController {
  constructor(private readonly compareService: CompareService) {}

  @UseGuards(JwtAuthGuard)
  @Post("jobs")
  submit(@Req() req: Request & { user?: { sub: number } }, @Body() dto: SubmitCompareJobsDto) {
    if (!req.user) throw new NotFoundException("missing user");
    return this.compareService.submitJob(req.user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get("jobs/:jobId")
  getJob(
    @Req() req: Request & { user?: { sub: number } },
    @Param() params: JobIdParamDto,
  ): JobStatusResponse<ComparisonResult> {
    if (!req.user) throw new NotFoundException("missing user");
    const job = this.compareService.getJob(params.jobId, req.user.sub);
    if (!job) throw new NotFoundException("job not found");
    return job;
  }
}


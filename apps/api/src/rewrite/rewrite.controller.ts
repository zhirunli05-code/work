import { Body, Controller, Get, NotFoundException, Param, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";

import type { RewriteResult } from "@spiders/shared";

import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SubmitRewriteJobsDto } from "../dto/rewrite/submit-rewrite-jobs.dto";
import { JobIdParamDto } from "../dto/common/job-id.params.dto";
import { RewriteService } from "./rewrite.service";

@Controller("rewrite")
export class RewriteController {
  constructor(private readonly rewriteService: RewriteService) {}

  @UseGuards(JwtAuthGuard)
  @Post("jobs")
  submit(
    @Req() req: Request & { user?: { sub: number } },
    @Body() dto: SubmitRewriteJobsDto,
  ): { jobId: string } {
    if (!req.user) throw new NotFoundException("missing user");
    return this.rewriteService.submitJob(req.user.sub, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get("jobs/:jobId")
  getJob(
    @Req() req: Request & { user?: { sub: number } },
    @Param() params: JobIdParamDto,
  ): { jobId: string; status: string; result?: RewriteResult } {
    if (!req.user) throw new NotFoundException("missing user");
    const job = this.rewriteService.getJob(params.jobId, req.user.sub);
    if (!job) throw new NotFoundException("job not found");
    return job;
  }
}


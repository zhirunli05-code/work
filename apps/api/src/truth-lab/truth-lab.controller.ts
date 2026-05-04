import { Body, Controller, Get, Param, Post, UseGuards, Request, BadRequestException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TruthLabService } from "./truth-lab.service";
import { SubmitTruthLabDto } from "../dto/truth-lab/submit-truth-lab.dto";
import type { TruthLabResult } from "@spiders/shared";

interface AuthRequest {
  user: { sub: number; email: string };
}

@Controller("api/truth-lab")
@UseGuards(JwtAuthGuard)
export class TruthLabController {
  constructor(private readonly truthLabService: TruthLabService) {}

  /**
   * POST /api/truth-lab/submit
   * 提交真相实验室任务
   */
  @Post("submit")
  submitTruthLab(@Request() req: AuthRequest, @Body() dto: SubmitTruthLabDto) {
    // 验证输入
    if (dto.inputType === "url" && !dto.url) {
      throw new BadRequestException("URL类型必须提供url");
    }
    if (dto.inputType === "text" && !dto.text) {
      throw new BadRequestException("文本类型必须提供text");
    }

    const result = this.truthLabService.submitTruthLabJob(req.user.id, dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * GET /api/truth-lab/:jobId
   * 获取真相实验室任务详情
   */
  @Get(":jobId")
  getTruthLabJob(@Request() req: AuthRequest, @Param("jobId") jobId: string) {
    const job = this.truthLabService.getJob(jobId, req.user.id);
    if (!job) {
      throw new BadRequestException("任务不存在或无权访问");
    }

    return {
      ok: true,
      data: job,
    };
  }

  /**
   * GET /api/truth-lab/history
   * 获取用户的分析历史
   */
  @Get()
  getTruthLabHistory(@Request() req: AuthRequest) {
    const history = this.truthLabService.historyForUser(req.user.sub);
    return {
      ok: true,
      data: history,
    };
  }
}

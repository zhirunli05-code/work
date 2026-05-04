import { Body, Controller, Get, Param, Post, UseGuards, Request, BadRequestException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { BiasMirrorService } from "./bias-mirror.service";
import { SubmitBiasMirrorDto } from "../dto/bias-mirror/submit-bias-mirror.dto";

interface AuthRequest {
  user: { sub: number; email: string };
}

@Controller("api/bias-mirror")
@UseGuards(JwtAuthGuard)
export class BiasMirrorController {
  constructor(private readonly biasMirrorService: BiasMirrorService) {}

  /**
   * POST /api/bias-mirror/submit
   * 提交偏见对照镜任务：对比两个信息源
   */
  @Post("submit")
  submitBiasMirror(@Request() req: AuthRequest, @Body() dto: SubmitBiasMirrorDto) {
    // 验证输入
    if (dto.left.inputType === "url" && !dto.left.url) {
      throw new BadRequestException("左侧URL类型必须提供url");
    }
    if (dto.left.inputType === "text" && !dto.left.text) {
      throw new BadRequestException("左侧文本类型必须提供text");
    }
    if (dto.right.inputType === "url" && !dto.right.url) {
      throw new BadRequestException("右侧URL类型必须提供url");
    }
    if (dto.right.inputType === "text" && !dto.right.text) {
      throw new BadRequestException("右侧文本类型必须提供text");
    }

    const result = this.biasMirrorService.submitBiasMirrorJob(req.user.sub, dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * GET /api/bias-mirror/:jobId
   * 获取偏见对照镜任务详情
   */
  @Get(":jobId")
  getBiasMirrorJob(@Request() req: AuthRequest, @Param("jobId") jobId: string) {
    const job = this.biasMirrorService.getJob(jobId, req.user.id);
    if (!job) {
      throw new BadRequestException("任务不存在或无权访问");
    }

    return {
      ok: true,
      data: job,
    };
  }

  /**
   * GET /api/bias-mirror/history
   * 获取用户的对比分析历史
   */
  @Get()
  getBiasMirrorHistory(@Request() req: AuthRequest) {
    const history = this.biasMirrorService.historyForUser(req.user.sub);
    return {
      ok: true,
      data: history,
    };
  }
}

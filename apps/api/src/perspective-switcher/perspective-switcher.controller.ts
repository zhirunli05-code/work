import { Body, Controller, Get, Param, Post, UseGuards, Request, BadRequestException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PerspectiveSwitcherService } from "./perspective-switcher.service";
import { SubmitPerspectiveSwitcherDto } from "../dto/perspective-switcher/submit-perspective-switcher.dto";

interface AuthRequest {
  user: { sub: number; email: string };
}

@Controller("api/perspective-switcher")
@UseGuards(JwtAuthGuard)
export class PerspectiveSwitcherController {
  constructor(private readonly perspectiveSwitcherService: PerspectiveSwitcherService) {}

  /**
   * POST /api/perspective-switcher/submit
   * 提交立场转换器任务
   */
  @Post("submit")
  submitPerspectiveSwitcher(@Request() req: AuthRequest, @Body() dto: SubmitPerspectiveSwitcherDto) {
    if (!dto.sourceText || dto.sourceText.trim().length === 0) {
      throw new BadRequestException("源文本不能为空");
    }

    const result = this.perspectiveSwitcherService.submitPerspectiveSwitcherJob(req.user.sub, dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * GET /api/perspective-switcher/:jobId
   * 获取立场转换器任务详情
   */
  @Get(":jobId")
  getPerspectiveSwitcherJob(@Request() req: AuthRequest, @Param("jobId") jobId: string) {
    const job = this.perspectiveSwitcherService.getJob(jobId, req.user.id);
    if (!job) {
      throw new BadRequestException("任务不存在或无权访问");
    }

    return {
      ok: true,
      data: job,
    };
  }

  /**
   * GET /api/perspective-switcher/history
   * 获取用户的视角转换历史
   */
  @Get()
  getPerspectiveSwitcherHistory(@Request() req: AuthRequest) {
    const history = this.perspectiveSwitcherService.historyForUser(req.user.sub);
    return {
      ok: true,
      data: history,
    };
  }
}

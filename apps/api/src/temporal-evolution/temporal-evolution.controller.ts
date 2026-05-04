import { Body, Controller, Get, Param, Post, Put, UseGuards, Request, BadRequestException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { TemporalEvolutionService } from "./temporal-evolution.service";
import { SubmitTemporalAnalysisDto, UpdateTimelineNodeDto } from "../dto/temporal-evolution/submit-temporal-analysis.dto";

interface AuthRequest {
  user: { sub: number; email: string };
}

@Controller("api/temporal-evolution")
@UseGuards(JwtAuthGuard)
export class TemporalEvolutionController {
  constructor(private readonly temporalEvolutionService: TemporalEvolutionService) {}

  /**
   * POST /api/temporal-evolution/submit
   * 提交舆论演化时间流分析任务
   */
  @Post("submit")
  submitTemporalAnalysis(@Request() req: AuthRequest, @Body() dto: SubmitTemporalAnalysisDto) {
    if (!dto.eventId || !dto.eventSignature) {
      throw new BadRequestException("事件ID和签名不能为空");
    }
    if (!dto.jobIds || dto.jobIds.length === 0) {
      throw new BadRequestException("至少需要一个相关的分析任务");
    }

    const result = this.temporalEvolutionService.submitTemporalAnalysis(req.user.sub, dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * GET /api/temporal-evolution/:jobId
   * 获取舆论演化时间流分析结果
   */
  @Get(":jobId")
  getTemporalAnalysis(@Request() req: AuthRequest, @Param("jobId") jobId: string) {
    const job = this.temporalEvolutionService.getJob(jobId, req.user.id);
    if (!job) {
      throw new BadRequestException("分析不存在或无权访问");
    }

    return {
      ok: true,
      data: job,
    };
  }

  /**
   * PUT /api/temporal-evolution/:jobId/node
   * 更新或添加时间线节点
   */
  @Put(":jobId/node")
  updateTimelineNode(@Request() req: AuthRequest, @Param("jobId") jobId: string, @Body() dto: UpdateTimelineNodeDto) {
    if (!dto.timestamp || !dto.category || !dto.title) {
      throw new BadRequestException("时间戳、分类和标题不能为空");
    }

    const result = this.temporalEvolutionService.updateTimelineNode(req.user.id, jobId, dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * GET /api/temporal-evolution/history
   * 获取用户的时间流分析历史
   */
  @Get()
  getTemporalHistory(@Request() req: AuthRequest) {
    const history = this.temporalEvolutionService.historyForUser(req.user.sub);
    return {
      ok: true,
      data: history,
    };
  }
}

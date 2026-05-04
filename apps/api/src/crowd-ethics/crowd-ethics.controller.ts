import { Body, Controller, Get, Param, Post, UseGuards, Request, BadRequestException } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CrowdEthicsService } from "./crowd-ethics.service";
import { SubmitBlindTestDto, BlindTestVoteDto, SubmitDebateArgumentDto } from "../dto/crowd-ethics/submit-blind-test.dto";

interface AuthRequest {
  user: { sub: number; email: string };
}

@Controller("api/crowd-ethics")
@UseGuards(JwtAuthGuard)
export class CrowdEthicsController {
  constructor(private readonly crowdEthicsService: CrowdEthicsService) {}

  /**
   * POST /api/crowd-ethics/blind-test
   * 提交盲测游戏
   */
  @Post("blind-test")
  submitBlindTest(@Request() req: AuthRequest, @Body() dto: SubmitBlindTestDto) {
    if (!dto.textSnapshot || dto.textSnapshot.trim().length === 0) {
      throw new BadRequestException("文本内容不能为空");
    }

    const result = this.crowdEthicsService.submitBlindTestGame(req.user.sub, dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * GET /api/crowd-ethics/game/:jobId
   * 获取众测游戏详情
   */
  @Get("game/:jobId")
  getGameJob(@Request() req: AuthRequest, @Param("jobId") jobId: string) {
    const job = this.crowdEthicsService.getJob(jobId, req.user.sub);
    if (!job) {
      throw new BadRequestException("游戏不存在或无权访问");
    }

    return {
      ok: true,
      data: job,
    };
  }

  /**
   * GET /api/crowd-ethics/challenge/:challengeId
   * 获取盲测挑战详情
   */
  @Get("challenge/:challengeId")
  getChallenge(@Param("challengeId") challengeId: string) {
    const challenge = this.crowdEthicsService.getChallenge(challengeId);
    if (!challenge) {
      throw new BadRequestException("挑战不存在");
    }

    return {
      ok: true,
      data: challenge,
    };
  }

  /**
   * POST /api/crowd-ethics/vote
   * 提交盲测评分
   */
  @Post("vote")
  submitVote(@Body() dto: BlindTestVoteDto) {
    if (!dto.challengeId) {
      throw new BadRequestException("挑战ID不能为空");
    }

    const result = this.crowdEthicsService.submitBlindTestVote(dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * POST /api/crowd-ethics/debate-argument
   * 提交社区辩论意见
   */
  @Post("debate-argument")
  submitDebateArgument(@Request() req: AuthRequest, @Body() dto: SubmitDebateArgumentDto) {
    if (!dto.debateId || !dto.argument) {
      throw new BadRequestException("辩论ID和意见不能为空");
    }

    const result = this.crowdEthicsService.submitDebateArgument(req.user.id, dto);
    return {
      ok: true,
      data: result,
    };
  }

  /**
   * GET /api/crowd-ethics/history
   * 获取用户的众测历史
   */
  @Get()
  getGameHistory(@Request() req: AuthRequest) {
    const history = this.crowdEthicsService.historyForUser(req.user.sub);
    return {
      ok: true,
      data: history,
    };
  }
}

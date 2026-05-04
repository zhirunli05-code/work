import { Body, Controller, Get, Param, Post, Req } from "@nestjs/common";
import type { Request } from "express";

import type {
  CrowdChallenge,
  CrowdChallengeStats,
} from "@spiders/shared";

import { JwtService } from "../auth/jwt.service";
import type { CrowdNextChallengeDto } from "../dto/crowd/next-crowd-challenge.dto";
import type { CrowdVoteDto } from "../dto/crowd/crowd-vote.dto";
import { ChallengeIdParamDto } from "../dto/common/challenge-id.params.dto";
import { CrowdService } from "./crowd.service";

@Controller("crowd")
export class CrowdController {
  constructor(
    private readonly crowdService: CrowdService,
    private readonly jwtService: JwtService,
  ) {}

  @Post("challenges/next")
  next(@Body() dto: CrowdNextChallengeDto): { challenge: CrowdChallenge } {
    return this.crowdService.nextChallenge(dto);
  }

  @Post("challenges/:challengeId/vote")
  vote(
    @Param() params: ChallengeIdParamDto,
    @Body() dto: CrowdVoteDto,
    @Req() req: Request,
  ) {
    const voterKey = this.resolveVoterKey(req);
    return this.crowdService.vote(params.challengeId, voterKey, dto);
  }

  @Get("challenges/:challengeId/stats")
  stats(
    @Param() params: ChallengeIdParamDto,
  ): CrowdChallengeStats | null {
    return this.crowdService.stats(params.challengeId);
  }

  private resolveVoterKey(req: Request) {
    const auth = req.headers.authorization;
    if (auth?.startsWith("Bearer ")) {
      const token = auth.slice("Bearer ".length);
      try {
        const payload = this.jwtService.verify(token);
        return `user:${payload.sub}`;
      } catch {
        // ignore
      }
    }
    const ip = req.ip ?? "unknown-ip";
    const ua = req.headers["user-agent"] ?? "";
    return `anon:${ip}:${String(ua).slice(0, 50)}`;
  }
}


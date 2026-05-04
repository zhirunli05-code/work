import { Module } from "@nestjs/common";
import { AnalysisSocketGateway } from "./socket/analysis.socket.gateway";
import { JwtService } from "./auth/jwt.service";
import { AuthController } from "./auth/auth.controller";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { AnalysisService } from "./analysis/analysis.service";
import { AnalysisController } from "./analysis/analysis.controller";
import { CompareService } from "./compare/compare.service";
import { CompareController } from "./compare/compare.controller";
import { RewriteService } from "./rewrite/rewrite.service";
import { RewriteController } from "./rewrite/rewrite.controller";
import { CrowdService } from "./crowd/crowd.service";
import { CrowdController } from "./crowd/crowd.controller";
import { CrowdEthicsService } from "./crowd-ethics/crowd-ethics.service";
import { CrowdEthicsController } from "./crowd-ethics/crowd-ethics.controller";
import { TimelineController } from "./timeline/timeline.controller";
import { TruthLabService } from "./truth-lab/truth-lab.service";
import { TruthLabController } from "./truth-lab/truth-lab.controller";
import { BiasMirrorService } from "./bias-mirror/bias-mirror.service";
import { BiasMirrorController } from "./bias-mirror/bias-mirror.controller";
import { PerspectiveSwitcherService } from "./perspective-switcher/perspective-switcher.service";
import { PerspectiveSwitcherController } from "./perspective-switcher/perspective-switcher.controller";
import { TemporalEvolutionService } from "./temporal-evolution/temporal-evolution.service";
import { TemporalEvolutionController } from "./temporal-evolution/temporal-evolution.controller";

@Module({
  controllers: [
    AuthController,
    AnalysisController,
    CompareController,
    RewriteController,
    CrowdController,
    CrowdEthicsController,
    TimelineController,
    TruthLabController,
    BiasMirrorController,
    PerspectiveSwitcherController,
    TemporalEvolutionController,
  ],
  providers: [
    AnalysisSocketGateway,
    JwtService,
    // Guards are injectable via Nest; keep them in providers.
    JwtAuthGuard,
    AnalysisService,
    CompareService,
    RewriteService,
    CrowdService,
    CrowdEthicsService,
    TruthLabService,
    BiasMirrorService,
    PerspectiveSwitcherService,
    TemporalEvolutionService,
  ],
})
export class AppModule {}


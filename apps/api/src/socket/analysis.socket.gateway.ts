import { Logger } from "@nestjs/common";
import {
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server } from "socket.io";
import type { Socket } from "socket.io";

import type {
  AnalysisResult,
  AnalysisStatusSocketPayload,
  TruthLabResult,
  TruthLabStatusUpdate,
  BiasMirrorResult,
} from "@spiders/shared";

type JoinRoomPayload = { jobId: string };

@WebSocketGateway({
  cors: { origin: true, credentials: true },
})
export class AnalysisSocketGateway {
  private readonly logger = new Logger(AnalysisSocketGateway.name);

  @WebSocketServer()
  server!: Server;

  @SubscribeMessage("analysis:join")
  async onJoinRoom(client: Socket, payload: JoinRoomPayload) {
    const jobId = payload.jobId;
    this.logger.log(`Socket joined room: ${jobId}`);
    // Client will receive emits for this room.
    client.join(jobId);
    return { ok: true };
  }

  @SubscribeMessage("truth-lab:join")
  async onTruthLabJoin(client: Socket, payload: JoinRoomPayload) {
    const jobId = payload.jobId;
    this.logger.log(`Truth Lab Socket joined room: ${jobId}`);
    client.join(`truth-lab:${jobId}`);
    return { ok: true };
  }

  @SubscribeMessage("bias-mirror:join")
  async onBiasMirrorJoin(client: Socket, payload: JoinRoomPayload) {
    const jobId = payload.jobId;
    this.logger.log(`Bias Mirror Socket joined room: ${jobId}`);
    client.join(`bias-mirror:${jobId}`);
    return { ok: true };
  }

  emitAnalysisStatus(jobId: string, payload: AnalysisStatusSocketPayload) {
    if (!this.server) return;
    this.server.to(jobId).emit("analysis:status", payload);
  }

  emitAnalysisDone(jobId: string, result: AnalysisResult) {
    if (!this.server) return;
    this.server.to(jobId).emit("analysis:done", { jobId, result });
  }

  // ============================================
  // 真相实验室专用WebSocket方法
  // ============================================

  /**
   * 发送真相实验室进度更新
   * 前端会看到"正在抓取网页..." -> "正在核对历史数据..." 等实时反馈
   */
  emitTruthLabStatusUpdate(jobId: string, update: TruthLabStatusUpdate) {
    if (!this.server) return;
    this.server.to(`truth-lab:${jobId}`).emit("truth-lab:status", update);
  }

  /**
   * 发送真相实验室完成事件及最终结果
   */
  emitTruthLabDone(jobId: string, result: TruthLabResult) {
    if (!this.server) return;
    this.server.to(`truth-lab:${jobId}`).emit("truth-lab:done", { jobId, result });
  }

  /**
   * 发送真相实验室错误信息
   */
  emitTruthLabError(jobId: string, errorMessage: string) {
    if (!this.server) return;
    this.server.to(`truth-lab:${jobId}`).emit("truth-lab:error", { jobId, error: errorMessage });
  }

  // ============================================
  // 偏见对照镜WebSocket方法
  // ============================================

  /**
   * 发送偏见对照镜完成事件及对比结果
   */
  emitBiasMirrorDone(jobId: string, result: BiasMirrorResult) {
    if (!this.server) return;
    this.server.to(`bias-mirror:${jobId}`).emit("bias-mirror:done", { jobId, result });
  }

  /**
   * 发送偏见对照镜错误信息
   */
  emitBiasMirrorError(jobId: string, errorMessage: string) {
    if (!this.server) return;
    this.server.to(`bias-mirror:${jobId}`).emit("bias-mirror:error", { jobId, error: errorMessage });
  }
}


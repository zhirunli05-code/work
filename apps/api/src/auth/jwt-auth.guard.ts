import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request } from "express";

import { JwtService, type JwtPayload } from "./jwt.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Request & { user?: JwtPayload }>();
    const auth = req.headers.authorization;
    if (!auth) throw new UnauthorizedException("missing Authorization header");

    const [scheme, token] = auth.split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new UnauthorizedException("invalid Authorization header format");
    }

    const payload = this.jwtService.verify(token);
    req.user = payload;
    return true;
  }
}


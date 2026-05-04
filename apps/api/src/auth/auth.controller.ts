import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";

import type { Request } from "express";

import type {
  AuthUserMeResponse,
  LoginResponse,
} from "@spiders/shared";

import { JwtAuthGuard } from "./jwt-auth.guard";
import { JwtService } from "./jwt.service";
import { LoginDto } from "../dto/auth/login.dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly jwtService: JwtService) {}

  @Post("login")
  login(@Body() body: LoginDto): LoginResponse {
    // MVP: accept any email/password; later replace with real user persistence.
    const email = body.email.toLowerCase();
    const userId = this.hashToUserId(email);

    const token = this.jwtService.sign({ sub: userId, email });
    return {
      token,
      user: { id: userId, email, createdAt: new Date().toISOString() },
    };
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  me(@Req() req: Request & { user?: { sub: number; email: string } }): AuthUserMeResponse {
    if (!req.user) {
      // guard should prevent this
      throw new Error("missing jwt user payload");
    }
    return {
      id: req.user.sub,
      email: req.user.email,
      createdAt: new Date().toISOString(),
    };
  }

  private hashToUserId(email: string) {
    let h = 0;
    for (let i = 0; i < email.length; i++) {
      h = (h * 31 + email.charCodeAt(i)) | 0;
    }
    return Math.abs(h) + 1;
  }
}


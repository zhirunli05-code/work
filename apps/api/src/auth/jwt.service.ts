import jwt from "jsonwebtoken";

export type JwtPayload = { sub: number; email: string };

export class JwtService {
  private readonly secret: string;

  constructor() {
    this.secret = process.env.JWT_SECRET ?? "dev-secret-change-me";
  }

  sign(payload: JwtPayload) {
    return jwt.sign(payload, this.secret, { expiresIn: "7d" });
  }

  verify(token: string): JwtPayload {
    const decoded = jwt.verify(token, this.secret);
    if (!decoded || typeof decoded === "string") {
      throw new Error("invalid jwt payload");
    }
    const payload = decoded as unknown as JwtPayload;
    if (typeof payload.sub !== "number" || typeof payload.email !== "string") {
      throw new Error("invalid jwt payload shape");
    }
    return payload;
  }
}


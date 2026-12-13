import { sign, verify } from "hono/jwt";
import { env } from "../config/env.js";
import { accessTokenSchema } from "../modules/auth/auth.schema.js";

export const generateAccessToken = async (
  userId: number,
  role: "USER" | "ADMIN",
  isVerified:boolean
) => {
  const now = Math.floor(Date.now() / 1000);

  return sign(
    {
      sub: String(userId),
      role,
      isVerified,
      type: "access",
      iat: now,
      exp: now + 15 * 60,
    },
    env.JWT_ACCESS_SECRET,
    "HS256"
  );
};

export const verifyAccessToken = async (token: string) => {
  const payload = await verify(
    token,
    env.JWT_ACCESS_SECRET,
    "HS256"
  );

  return accessTokenSchema.parse(payload);
};
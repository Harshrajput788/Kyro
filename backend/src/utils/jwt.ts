import { sign, verify } from "hono/jwt";
import { env } from "../config/env.js";
import { accessTokenSchema, refreshTokenSchema, type RefreshTokenPayload } from "../modules/auth/auth.schema.js";
import { randomUUID } from "node:crypto";



export const generateAccessToken = async (
  userId: number,
  role: "USER" | "ADMIN",
  isVerified: boolean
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

export const generateRefreshToken = async (userID: number,sessionId?:string) => {
  const now = Math.floor(Date.now()/1000);  

  const sid = sessionId ?? randomUUID();
  const jti = randomUUID();

  const expiresAt = now + 7 * 24 * 60 * 60;

  const payload:RefreshTokenPayload ={
    sub:String(userID),
    sid,
    jti,
    type:"refresh",
    iat:now,
    exp:expiresAt
  }

  const refreshToken = await sign(
    payload,
    env.JWT_REFRESH_SECRET,
    "HS256"
  )

  return {
    refreshToken,
    sid,
    jti,
    expiresAt
  }
}

export const verifyAccessToken = async (token: string) => {
  const payload = await verify(
    token,
    env.JWT_ACCESS_SECRET,
    "HS256"
  );

  return accessTokenSchema.parse(payload);
};

export const verifyRefreshToken = async (token:string):Promise<RefreshTokenPayload> => {
  const payload  = await verify(
    token,
    env.JWT_REFRESH_SECRET,
    "HS256"
  )

  return refreshTokenSchema.parse(payload)
}
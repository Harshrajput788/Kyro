import { sign, verify } from "hono/jwt";
import { env } from "../config/env.js";
import { accessTokenSchema, refreshTokenSchema } from "../modules/auth/auth.schema.js";
import { randomUUID } from "node:crypto";
export const generateAccessToken = async (userId, role, isVerified) => {
    const now = Math.floor(Date.now() / 1000);
    return sign({
        sub: String(userId),
        role,
        isVerified,
        type: "access",
        iat: now,
        exp: now + 15 * 60,
    }, env.JWT_ACCESS_SECRET, "HS256");
};
export const generateRefreshToken = async (userID, sessionId) => {
    const now = Math.floor(Date.now() / 1000);
    const sid = sessionId ?? randomUUID();
    const jti = randomUUID();
    const expiresAt = now + 7 * 24 * 60 * 60;
    const payload = {
        sub: String(userID),
        sid,
        jti,
        type: "refresh",
        iat: now,
        exp: expiresAt
    };
    const refreshToken = await sign(payload, env.JWT_REFRESH_SECRET, "HS256");
    return {
        refreshToken,
        sid,
        jti,
        expiresAt
    };
};
export const verifyAccessToken = async (token) => {
    const payload = await verify(token, env.JWT_ACCESS_SECRET, "HS256");
    return accessTokenSchema.parse(payload);
};
export const verifyRefreshToken = async (token) => {
    const payload = await verify(token, env.JWT_REFRESH_SECRET, "HS256");
    return refreshTokenSchema.parse(payload);
};
//# sourceMappingURL=jwt.js.map
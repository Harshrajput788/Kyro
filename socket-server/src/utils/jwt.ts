import { verify } from "hono/jwt";
import { z } from "zod";
import { env } from "../config/env.js";

const accessTokenSchema = z.object({
    sub: z.string().regex(/^[1-9]\d*$/),
    role: z.enum(["USER", "ADMIN"]),
    isVerified: z.boolean(),
    type: z.literal("access"),
    iat: z.number().int().positive(),
    exp: z.number().int().positive(),
});

export type AccessTokenPayload = z.infer<
    typeof accessTokenSchema
>;

export const verifyAccessToken = async (
    token: string
): Promise<AccessTokenPayload> => {
    const payload = await verify(
        token,
        env.JWT_ACCESS_SECRET,
        "HS256"
    );

    return accessTokenSchema.parse(payload);
};
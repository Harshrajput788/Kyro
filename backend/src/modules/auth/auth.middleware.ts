import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { verifyAccessToken } from "../../utils/jwt.js";
import { ApiError } from "../../utils/ApiError.js";
import type { AccessTokenPayload } from "./auth.schema.js";

export type AuthEnv = {
    Variables: {
        user: AccessTokenPayload;
        file:File;
        blogId?:number;
    };
};

export const authenticate = createMiddleware<AuthEnv>(
    async (c, next) => {
        const accessToken = getCookie(c, "accessToken");

        if (!accessToken) {
            throw new ApiError(401, "Authentication required");
        }

        let payload: AccessTokenPayload;

        try {
            payload = await verifyAccessToken(accessToken);
        } catch (error) {
            console.error("Access token verification faild",error)

            throw new ApiError(401, "Invalid or expired access token");
        }

        c.set("user", payload);

        await next();
    }
);
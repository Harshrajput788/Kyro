import { createMiddleware } from "hono/factory";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const allowedOrigin = new Set([
    new URL(env.CLIENT_URL).origin,
]);

const safeMethods = new Set([
    "GET",
    "HEAD",
    "OPTIONS",
]);

export const originProtection = createMiddleware(
    async (c, next) => {
        if (safeMethods.has(c.req.method)) {
            await next();
            return;
        }

        // Trusted internal socket-server requests are authenticated
        // separately through socketInternalAuth.
        const internalSecret = c.req.header("x-socket-secret");

        if (internalSecret) {
            await next();
            return;
        }

        const origin = c.req.header("Origin");

        if (!origin || !allowedOrigin.has(origin)) {
            throw new ApiError(
                403,
                "Request origin is not allowed"
            );
        }

        await next();
    }
);
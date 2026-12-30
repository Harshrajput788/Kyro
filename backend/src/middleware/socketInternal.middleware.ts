import { createMiddleware } from "hono/factory";
import { timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

export const socketInternalAuth = createMiddleware(
    async (c, next) => {
        const providedSecret = c.req.header("x-socket-secret");

        if (!providedSecret) {
            return c.json(
                {
                    success: false,
                    message: "Unauthorized",
                },
                401
            );
        }

        const expected = Buffer.from(
            env.SOCKET_INTERNAL_SECRET
        );

        const provided = Buffer.from(providedSecret);

        if (
            expected.length !== provided.length ||
            !timingSafeEqual(expected, provided)
        ) {
            return c.json(
                {
                    success: false,
                    message: "Unauthorized",
                },
                401
            );
        }

        await next();
    }
);
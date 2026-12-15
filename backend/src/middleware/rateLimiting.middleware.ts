import { createMiddleware } from "hono/factory";
import { getConnInfo } from "@hono/node-server/conninfo";
import { redis } from "../config/redis.js";
import { ApiError } from "../utils/ApiError.js";
import type { AuthEnv } from "../modules/auth/auth.middleware.js";
import { createHash } from "node:crypto";

interface RateLimiterOptions {
    prefix: string;
    maxRequest: number;
    windowsSec: number;
    type: "ip" | "user" | "account";
}

export const rateLimiting = (options: RateLimiterOptions) => {
    try {
        if (
            !Number.isSafeInteger(options.maxRequest) ||
            options.maxRequest <= 0 ||
            !Number.isSafeInteger(options.windowsSec) ||
            options.windowsSec <= 0 ||
            !options.prefix.trim()
        ) {
            throw new ApiError(500, "Invalid rate limit configuration");
        }

        return createMiddleware<AuthEnv>(async (c, next) => {

            let identifier: string;

            if (options.type === "user") {
                const user = c.get("user");

                if (!user) {
                    throw new ApiError(401, "Authentication required");
                }

                identifier = user.sub;
            }

            else if (options.type === "account") {
                const body = await c.req.json<{ email?: unknown }>();

                if (
                    typeof body?.email !== "string" ||
                    !body.email.trim()
                ) {
                    throw new ApiError(400, "Valid email is required");
                }

                const email = body.email.trim().toLowerCase();

                identifier = createHash("sha256")
                    .update(email)
                    .digest("hex");
            }

            else {
                const connection = getConnInfo(c);
                const ip = connection.remote.address;

                if (!ip) {
                    throw new ApiError(
                        500,
                        "Unable to identify client IP"
                    );
                }

                identifier = ip;
            }

            const key = `rate-limit:${options.prefix}:${options.type}:${identifier}`;

            const [count, ttl] = await redis.eval(
                `
            local count = redis.call("INCR", KEYS[1])
            local ttl = redis.call("TTL", KEYS[1])

            if count == 1 or ttl == -1 then
                redis.call("EXPIRE", KEYS[1], ARGV[1])
                ttl = tonumber(ARGV[1])
            end

            return {count, ttl}
            `,
                1,
                key,
                options.windowsSec
            ) as [number, number];

            const remaining = Math.max(
                0,
                options.maxRequest - count
            );

            const resetAt = Math.floor(Date.now() / 1000) + ttl;

            c.header(
                "X-RateLimit-Limit",
                String(options.maxRequest)
            );

            c.header(
                "X-RateLimit-Remaining",
                String(remaining)
            );

            c.header(
                "X-RateLimit-Reset",
                String(resetAt)
            );

            if (count > options.maxRequest) {
                c.header(
                    "Retry-After",
                    String(Math.max(1, ttl))
                );

                throw new ApiError(429, "Too many requests");
            }

            await next();
        });
    } catch (error) {
        console.error("Rate limiter unavailable:", error);

        throw new ApiError(
            503,
            "Service temporarily unavailable. Please try again later."
        );
    }
};
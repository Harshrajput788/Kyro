import { createMiddleware } from "hono/factory";
import type { AuthEnv } from "../modules/auth/auth.middleware.js";
import { ApiError } from "../utils/ApiError.js";


type role = "USER" | "ADMIN";

export const requireRole = (...roles:role[]) => {
    return createMiddleware<AuthEnv>(async (c, next) => {
        const user = c.get("user");

         if (!user) {
            throw new ApiError(401, "Authentication required");
        }

        if (!roles.includes(user.role)) {
            throw new ApiError(403, "Access denied");
        }

        await next();
    })
}
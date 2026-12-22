import { createMiddleware } from "hono/factory";
import { ApiError } from "../utils/ApiError.js";
export const requiredVerified = createMiddleware(async (c, next) => {
    const user = c.get("user");
    if (!user) {
        throw new ApiError(401, "Authentication required");
    }
    if (!user.isVerified) {
        throw new ApiError(403, "Please verify your email address first");
    }
    await next();
});
//# sourceMappingURL=verified.middleware.js.map
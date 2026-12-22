import { createMiddleware } from "hono/factory";
import { ApiError } from "../utils/ApiError.js";
export const requireRole = (...roles) => {
    return createMiddleware(async (c, next) => {
        const user = c.get("user");
        if (!user) {
            throw new ApiError(401, "Authentication required");
        }
        if (!roles.includes(user.role)) {
            throw new ApiError(403, "Access denied");
        }
        await next();
    });
};
//# sourceMappingURL=role.middleware.js.map
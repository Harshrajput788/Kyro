import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { verifyAccessToken } from "../../utils/jwt.js";
import { ApiError } from "../../utils/ApiError.js";
export const authenticate = createMiddleware(async (c, next) => {
    const accessToken = getCookie(c, "accessToken");
    if (!accessToken) {
        throw new ApiError(401, "Authentication required");
    }
    let payload;
    try {
        payload = await verifyAccessToken(accessToken);
    }
    catch (error) {
        console.error("Access token verification faild", error);
        throw new ApiError(401, "Invalid or expired access token");
    }
    c.set("user", payload);
    await next();
});
//# sourceMappingURL=auth.middleware.js.map
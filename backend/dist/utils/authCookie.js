import { setCookie } from "hono/cookie";
import { env } from "../config/env.js";
export const setAuthCookies = (c, accessToken, refreshToken, expiresAt) => {
    const secure = env.NODE_ENV === "production";
    setCookie(c, "accessToken", accessToken, {
        httpOnly: true,
        secure,
        sameSite: "Lax",
        maxAge: 15 * 60,
        path: "/"
    });
    setCookie(c, "refreshToken", refreshToken, {
        httpOnly: true,
        secure,
        sameSite: "Lax",
        maxAge: expiresAt - Math.floor(Date.now() / 1000),
        path: "/api/auth"
    });
};
//# sourceMappingURL=authCookie.js.map
import { setCookie } from "hono/cookie";
import { env } from "../config/env.js";
import type { Context } from "hono";

export const setAuthCookies = (
    c:Context,
    accessToken:string,
    refreshToken:string,
    expiresAt:number
) => {
    const secure = env.NODE_ENV === "production"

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
}
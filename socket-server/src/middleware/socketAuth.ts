import type { Socket } from "socket.io";
import * as cookie from "cookie";
import { verifyAccessToken, type AccessTokenPayload } from "../utils/jwt.js";

declare module "socket.io" {
    interface Socket {
        user?: AccessTokenPayload;
    }
}

export interface AuthenticatedSocket extends Socket {}

export const socketAuth = async (
    socket: AuthenticatedSocket,
    next: (err?: Error) => void
) => {
    try {
        const cookieHeader = socket.handshake.headers.cookie;

        if (!cookieHeader) {
            return next(new Error("Authentication required"));
        }

        const cookies = cookie.parseCookie(cookieHeader);
        const accessToken = cookies.accessToken;

        if (!accessToken) {
            return next(new Error("Authentication required"));
        }

        const user = await verifyAccessToken(accessToken);

        socket.user = user;

        next();
    } catch (error) {
        console.error("Socket authentication failed:", error);
        next(new Error("Invalid or expired access token"));
    }
};
import { Hono } from "hono";
import { register, login, getMe, logout, sendVerificationEmail, verifyEmail, changePassword, sendForgotPassword, refreshAccessToken } from "./auth.controller.js";
import { authenticate } from "./auth.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
const auth = new Hono();
// Authentication
auth.post("/register", rateLimiting({ prefix: "register", maxRequest: 5, windowsSec: 900, type: "ip" }), register);
auth.post("/login", rateLimiting({ prefix: "login", maxRequest: 10, windowsSec: 900, type: "ip" }), rateLimiting({ prefix: "login", maxRequest: 15, windowsSec: 900, type: "account" }), login);
auth.post("/refresh-token", rateLimiting({ prefix: "refresh-token", maxRequest: 30, windowsSec: 60, type: "ip" }), refreshAccessToken);
auth.post("/logout", rateLimiting({ prefix: "logout", maxRequest: 20, windowsSec: 60, type: "ip" }), logout);
// Current user
auth.get("/me", authenticate, rateLimiting({ prefix: "me", maxRequest: 60, windowsSec: 60, type: "user" }), getMe);
// Email verification
auth.post("/send-verifiction-code", authenticate, rateLimiting({ prefix: "send-verifiction-code", maxRequest: 5, windowsSec: 900, type: "user" }), sendVerificationEmail);
auth.post("/verify-email", authenticate, rateLimiting({ prefix: "verify-email", maxRequest: 5, windowsSec: 300, type: "user" }), verifyEmail);
// Password recovery
auth.post("/forgot-password", rateLimiting({ prefix: "forgot-password", maxRequest: 5, windowsSec: 900, type: "ip" }), rateLimiting({ prefix: "forgot-password", maxRequest: 5, windowsSec: 900, type: "account" }), sendForgotPassword);
auth.post("/reset-password", rateLimiting({ prefix: "reset-password", maxRequest: 10, windowsSec: 900, type: "ip" }), rateLimiting({ prefix: "reset-password", maxRequest: 10, windowsSec: 900, type: "account" }), changePassword);
export default auth;
//# sourceMappingURL=auth.routes.js.map
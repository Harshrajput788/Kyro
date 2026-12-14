import { Hono } from "hono";
import { register, login, getMe, logout, sendVerificationEmail, verifyEmail, changePassword, sendForgotPassword, refreshAccessToken } from "./auth.controller.js";
import { authenticate,type AuthEnv } from "./auth.middleware.js";

const auth = new Hono<AuthEnv>();

// Authentication
auth.post("/register", register);
auth.post("/login", login);
auth.post("/refresh-token", refreshAccessToken);
auth.post("/logout", logout);

// Current user
auth.get("/me", authenticate, getMe);

// Email verification
auth.post("/send-verification-code", authenticate, sendVerificationEmail);
auth.post("/verify-email", authenticate, verifyEmail);

// Password recovery
auth.post("/forgot-password", sendForgotPassword);
auth.post("/reset-password", changePassword);

export default auth;
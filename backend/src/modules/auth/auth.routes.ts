import { Hono } from "hono";
import { register, login, getMe, logout, sendVerificationEmail, verifyEmail, changePassword, sendForgotPassword } from "./auth.controller.js";
import { authenticate } from "./auth.middleware.js";

const auth = new Hono();

auth.get("/me",authenticate,getMe);

auth.post("/register", register);
auth.post("/login", login);
auth.post("/logout",logout);

auth.post("/send-verification-code",authenticate,sendVerificationEmail);
auth.post("/verify-email",authenticate,verifyEmail)

auth.post("/forgot-password", sendForgotPassword);
auth.post("/reset-password", changePassword);

export default auth;
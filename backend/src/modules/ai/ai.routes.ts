import { Hono } from "hono";
import { authenticate,type AuthEnv } from "../auth/auth.middleware.js";
import { requiredVerified } from "../../middleware/verified.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { chatWithAI } from "./ai.controller.js";

const ai = new Hono<AuthEnv>();

ai.post("/chat",authenticate,requiredVerified,rateLimiting({prefix:"ai-chat",maxRequest:10,windowsSec:3600,type:"user"}),chatWithAI);

export default ai;
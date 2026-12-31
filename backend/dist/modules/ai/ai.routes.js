import { Hono } from "hono";
import { authenticate } from "../auth/auth.middleware.js";
import { requiredVerified } from "../../middleware/verified.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { chatWithAI } from "./ai.controller.js";
const ai = new Hono();
ai.post("/chat", authenticate, requiredVerified, rateLimiting({ prefix: "ai-chat", maxRequest: 10, windowsSec: 3600, type: "user" }), chatWithAI);
export default ai;
//# sourceMappingURL=ai.routes.js.map
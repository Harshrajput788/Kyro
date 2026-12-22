import { Hono } from "hono";
import { authenticate } from "../auth/auth.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { createConversation } from "./conversation.controller.js";
const conversation = new Hono();
conversation.post("/", authenticate, rateLimiting({ prefix: "create-conversation", maxRequest: 20, windowsSec: 60, type: "user" }), createConversation);
export default conversation;
//# sourceMappingURL=conversation.routes.js.map
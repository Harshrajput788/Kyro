import { Hono } from "hono";
import { authenticate } from "../auth/auth.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { createConversation, createMessageInternal, getConversationById, getConversationMessages, getConversations, updateMessageStatusInternal, verifyConversationMembership } from "./conversation.controller.js";
const conversation = new Hono();
conversation.get("/", authenticate, rateLimiting({ prefix: "get-conversation", maxRequest: 60, windowsSec: 60, type: "user" }), getConversations);
conversation.get("/:conversationId", authenticate, rateLimiting({ prefix: "get-conversation", maxRequest: 60, windowsSec: 60, type: "user" }), getConversationById);
conversation.get("/internal/verify-membership", verifyConversationMembership);
conversation.get("/:conversationId/messages", authenticate, rateLimiting({ prefix: "get-conversation-messages", maxRequest: 60, windowsSec: 60, type: "user" }), getConversationMessages);
conversation.post("/", authenticate, rateLimiting({ prefix: "create-conversation", maxRequest: 20, windowsSec: 60, type: "user" }), createConversation);
conversation.post("/internal/message", createMessageInternal);
conversation.post("/internal/message-status", updateMessageStatusInternal);
export default conversation;
//# sourceMappingURL=conversation.routes.js.map
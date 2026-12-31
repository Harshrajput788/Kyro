import { Hono } from "hono";
import { authenticate } from "../auth/auth.middleware.js";
import { requiredVerified } from "../../middleware/verified.middleware.js";
import { requireRole } from "../../middleware/role.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { createTag, getTags, deleteTag } from "./tag.controller.js";
const tag = new Hono();
tag.get("/", rateLimiting({ prefix: "get-tags", maxRequest: 60, windowsSec: 60, type: "ip" }), getTags);
tag.post("/", authenticate, requiredVerified, requireRole("ADMIN"), rateLimiting({ prefix: "create-tag", maxRequest: 10, windowsSec: 60, type: "user" }), createTag);
tag.delete("/:id", authenticate, requiredVerified, requireRole("ADMIN"), rateLimiting({ prefix: "delete-tag", maxRequest: 10, windowsSec: 60, type: "user" }), deleteTag);
export default tag;
//# sourceMappingURL=tag.routes.js.map
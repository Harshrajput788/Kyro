import { Hono } from "hono";
import { authenticate } from "../auth/auth.middleware.js";
import { requireRole } from "../../middleware/role.middleware.js";
import { requiredVerified } from "../../middleware/verified.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { createCategory, getCategories, updateCategory, deleteCategory } from "./category.controller.js";
const category = new Hono();
category.get("/", rateLimiting({ prefix: "get-categories", maxRequest: 60, windowsSec: 60, type: "ip" }), getCategories);
category.use("*", authenticate, requiredVerified, requireRole("ADMIN"));
category.use("*", rateLimiting({
    prefix: "manage-category",
    maxRequest: 20,
    windowsSec: 60,
    type: "user"
}));
category.post("/", createCategory);
category.patch("/:id", updateCategory);
category.delete("/:id", deleteCategory);
export default category;
//# sourceMappingURL=category.routes.js.map
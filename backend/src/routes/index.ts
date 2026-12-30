import { Hono } from "hono";

import health from "../modules/health/health.routes.js";
import auth from "../modules/auth/auth.routes.js"
import profile from "../modules/profile/profile.routes.js";
import blog from "../modules/blog/blog.routes.js";
import category from "../modules/category/category.routes.js";
import tag from "../modules/tag/tag.routes.js";
import conversation from "../modules/conversation/conversation.routes.js";
import user from "../modules/user/user.routes.js";
import ai from "../modules/ai/ai.routes.js";
import call from "../modules/call/call.routes.js";

const router = new Hono();

router.route("/health", health);
router.route("/auth",auth);
router.route("/profile",profile);
router.route("/user",user);
router.route("/blog",blog);
router.route("/category",category);
router.route("/tag",tag);
router.route("/conversation",conversation);
router.route("/call",call);
router.route("/ai",ai);

export default router;
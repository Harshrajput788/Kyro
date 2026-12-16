import { Hono } from "hono";

import health from "../modules/health/health.routes.js";
import auth from "../modules/auth/auth.routes.js"
import profile from "../modules/profile/profile.routes.js";

const router = new Hono();

router.route("/health", health);
router.route("/auth",auth);
router.route("/profile",profile);

export default router;
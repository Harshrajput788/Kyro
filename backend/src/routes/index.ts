import { Hono } from "hono";

import health from "../modules/health/health.routes.js";
import auth from "../modules/auth/auth.routes.js"

const router = new Hono();

router.route("/health", health);
router.route("/auth",auth);

export default router;
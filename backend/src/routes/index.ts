import { Hono } from "hono";

import health from "../modules/health/health.routes.js";

const router = new Hono();

router.route("/health", health);

export default router;
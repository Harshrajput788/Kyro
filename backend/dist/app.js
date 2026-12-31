import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { errorHandler } from "./middleware/error.middleware.js";
import { env } from "./config/env.js";
import { csrfProtection } from "./middleware/csrf.middleware.js";
import router from "./routes/index.js";
import { originProtection } from "./middleware/origin.middleware.js";
const app = new Hono();
app.use("*", logger());
app.use("*", secureHeaders());
app.use("*", cors({
    origin: env.CLIENT_URL,
    allowMethods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allowHeaders: [
        "Content-Type",
        "Authorization",
    ],
    credentials: true,
    maxAge: 86400,
}));
app.use("*", csrfProtection);
app.use("*", originProtection);
app.route("/api", router);
app.onError(errorHandler);
app.notFound((c) => {
    return c.json({
        success: false,
        message: "Route not found",
    }, 404);
});
export default app;
//# sourceMappingURL=app.js.map
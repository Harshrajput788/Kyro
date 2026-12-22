import { csrf } from "hono/csrf";
import { env } from "../config/env.js";
export const csrfProtection = csrf({
    origin: env.CLIENT_URL
});
//# sourceMappingURL=csrf.middleware.js.map
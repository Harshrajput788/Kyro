import { Hono } from "hono";
import { authenticate } from "../auth/auth.middleware.js";
import { socketInternalAuth } from "../../middleware/socketInternal.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { createCallInternal, updateCallStatusInternal, getCallHistory, } from "./call.controller.js";
const call = new Hono();
call.post("/internal/initiate", socketInternalAuth, createCallInternal);
call.patch("/internal/:socketCallId/status", socketInternalAuth, updateCallStatusInternal);
call.get("/history", authenticate, rateLimiting({ prefix: "get-call-history", maxRequest: 60, windowsSec: 60, type: "user", }), getCallHistory);
export default call;
//# sourceMappingURL=call.routes.js.map
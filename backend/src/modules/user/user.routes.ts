import { Hono } from "hono";

import {
    authenticate,
    type AuthEnv,
} from "../auth/auth.middleware.js";

import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";

import { searchUsersController } from "./user.controller.js";

const user = new Hono<AuthEnv>();

user.get(
    "/search",
    authenticate,
    rateLimiting({
        prefix: "user-search",
        maxRequest: 30,
        windowsSec: 60,
        type: "user",
    }),
    searchUsersController
);

export default user;
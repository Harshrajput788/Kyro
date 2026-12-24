import type { Context } from "hono";

import type { AuthEnv } from "../auth/auth.middleware.js";

import { searchUsers } from "./user.service.js";

import { ApiError } from "../../utils/ApiError.js";

export const searchUsersController = async (c: Context<AuthEnv>) => {
    const query = c.req.query("q")?.trim() ?? "";

    const page = Number(c.req.query("page") ?? 1);
    const limit = Number(c.req.query("limit") ?? 10);

    const authUser = c.get("user");
    const currentUserId = Number(authUser.sub);

    if (!Number.isSafeInteger(currentUserId) || currentUserId <= 0) {
        throw new ApiError(401, "Unauthorized");
    }

    if (query.length < 2) {
        throw new ApiError(400, "Search query must contain at least 2 characters");
    }

    if (query.length > 50) {
        throw new ApiError(400, "Search query cannot exceed 50 characters");
    }

    if (!Number.isSafeInteger(page) || page < 1) {
        throw new ApiError(400, "Invalid page number");
    }

    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 20) {
        throw new ApiError(400, "Limit must be between 1 and 20");
    }

    const result = await searchUsers({
        query,
        currentUserId,
        page,
        limit,
    });

    return c.json(
        {
            success: true,
            message: "Users fetched successfully",
            data: result.users,
            pagination: result.pagination,
        },
        200
    );
};
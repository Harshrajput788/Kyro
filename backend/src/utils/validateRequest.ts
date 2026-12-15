import { Context } from "hono";
import z from "zod";
import { ApiError } from "./ApiError.js";

export const validateRequest = async <T extends z.ZodType>(c:Context,schema:T) => {
    let body:unknown;

    try {
        body = await c.req.json();
    } catch (error) {
        throw new ApiError(400,"Invalid JSON request body");
    }

    const result = schema.safeParse(body);

    if (!result.success) {
        throw new ApiError(
            400,
            "Validation failed",
            result.error.issues
        );
    }

    return result.data;
};
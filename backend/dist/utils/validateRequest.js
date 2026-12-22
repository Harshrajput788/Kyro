import { Context } from "hono";
import z from "zod";
import { ApiError } from "./ApiError.js";
export const validateRequest = async (c, schema) => {
    let body;
    try {
        body = await c.req.json();
    }
    catch (error) {
        throw new ApiError(400, "Invalid JSON request body");
    }
    const result = schema.safeParse(body);
    if (!result.success) {
        throw new ApiError(400, "Validation failed", result.error.issues);
    }
    return result.data;
};
//# sourceMappingURL=validateRequest.js.map
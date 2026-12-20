import { createMiddleware } from "hono/factory";
import { ApiError } from "../utils/ApiError.js";
import type { AuthEnv } from "../modules/auth/auth.middleware.js";
import { blogIdSchema } from "../modules/blog/blog.schema.js";
import { prisma } from "../config/db.js";

export const requireBlogOwnership = createMiddleware<AuthEnv>(async (c, next) => {
    const authorId = Number(c.get("user").sub)

    if (!authorId) {
        throw new ApiError(401, "Authentication required");
    }

    const result = blogIdSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid blog ID");
    }

    const { id } = result.data;

    const blog = await prisma.blog.findFirst({
        where: {
            id,
            authorId,
            isDeleted: false
        },
        select: {
            id: true
        }
    });

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    c.set("blogId", blog.id);

    await next();
})
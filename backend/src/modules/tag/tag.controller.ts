import type { Context } from "hono";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { prisma } from "../../config/db.js"
import { ApiError } from "../../utils/ApiError.js";
import { validateRequest } from "../../utils/validateRequest.js";
import slugify from "slugify";
import { setCache, getCache } from "../../utils/cache.js";
import { getTagCacheKey, getTagCacheVersion, invalidateTagCache } from "./tag.cache.js";

import { createTagSchema, tagIdSchema, getTagsSchema } from "./tag.schema.js"
import { invalidateBlogCache } from "../blog/blog.cache.js";

export const createTag = async (c: Context<AuthEnv>) => {
    const { name } = await validateRequest(c, createTagSchema);

    const slug = slugify(name, {
        lower: true,
        strict: true,
        trim: true
    });

    if (!slug) {
        throw new ApiError(400, "Invalid tag name");
    }

    const tag = await prisma.tag.upsert({
        where: { slug },
        update: {},
        create: { name, slug }
    });

    await invalidateTagCache();

    return c.json({
        success: true,
        message: "Tag available",
        data: tag
    }, 200);
}

export const getTags = async (c: Context<AuthEnv>) => {
    const result = getTagsSchema.safeParse(c.req.query());

    if (!result.success) {
        throw new ApiError(400, "Invalid query parameters");
    }

    const { search, page, limit } = result.data;

    const version = await getTagCacheVersion();

    const cacheKey = version
        ? getTagCacheKey(version, search ?? "", page, limit)
        : null;

    if (cacheKey) {
        const cached = await getCache(cacheKey);

        if (cached !== null) {
            c.header("X-Cache", "HIT");

            return c.json({
                success: true,
                data: cached,
                pagination: { page, limit }
            }, 200);
        }
    }

    const tags = await prisma.tag.findMany({
        where: search ? {
            name: {
                contains: search,
                mode: "insensitive"
            },
        } : {},

        skip: (page - 1) * limit,
        take: limit,
        orderBy: [
            { name: "asc" },
            { id: "asc" }
        ]
    })

    if (cacheKey) {
        await setCache(cacheKey, tags, 300);
    }

    c.header("X-Cache", "MISS");

    return c.json({
        success: true,
        data: tags,
        pagination: {
            page,
            limit
        }
    }, 200);
}

export const deleteTag = async (c: Context<AuthEnv>) => {

    const result = tagIdSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid tag ID");
    }

    const { id } = result.data;

    const blogs = await prisma.blog.findMany({
        where: {
            tags: {
                some: {
                    tagId: id
                }
            }
        },
        select: {
            slug: true
        }
    });

    await prisma.tag.delete({
        where: { id }
    });

    await Promise.all([
        invalidateTagCache(),
        ...blogs.map(({ slug }) => invalidateBlogCache(slug))
    ]);

    return c.json({
        success: true,
        message: "Tag deleted successfully"
    }, 200);
};
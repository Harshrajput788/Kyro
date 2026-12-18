import { deleteCache } from "../../utils/cache.js";
import { randomUUID, createHash } from "node:crypto";
import { redis } from "../../config/redis.js";
import { prisma } from "../../config/db.js";
import { getCache } from "../../utils/cache.js";
import { validateCachedPublicBlogs } from "./blog.service.js";

export const invalidateBlogsByCategory = async (
    categoryId: number
) => {
    const blogs = await prisma.blog.findMany({
        where: { categoryId },
        select: { slug: true }
    });

    await Promise.all(
        blogs.map(({ slug }) => invalidateBlogCache(slug))
    );
};

export const BLOG_CACHE_KEYS = {
    PUBLIC: (slug: string) => `cache:blog:public:${slug}`
} as const;

export const invalidateBlogCache = async (slug: string) => {
    await deleteCache(BLOG_CACHE_KEYS.PUBLIC(slug));
};

const BLOG_CACHE_VERSION_KEY = "cache:blog:version";

export const getBlogCacheVersion = async () => {
    try {
        const version = await redis.get(BLOG_CACHE_VERSION_KEY);

        if (version) return version;

        await redis.set(
            BLOG_CACHE_VERSION_KEY,
            randomUUID(),
            "NX"
        );

        return await redis.get(BLOG_CACHE_VERSION_KEY);
    } catch (error) {
        console.error("Blog cache version error:", error);
        return null;
    }
};

export const invalidateBlogListings = async () => {
    try {
        await redis.set(
            BLOG_CACHE_VERSION_KEY,
            randomUUID()
        );
    } catch (error) {
        console.error("Blog cache invalidation failed:", error);
    }
};

export const getBlogListingCacheKey = (
    version: string,
    type: "list" | "trending" | "related",
    params: object
) => {
    const hash = createHash("sha256")
        .update(JSON.stringify(params))
        .digest("hex");

    return `cache:blog:${type}:${version}:${hash}`;
};

interface CachedBlogResponse {
    data: { id: number }[];
}

export const getPublicBlogCache = async <
    T extends CachedBlogResponse
>(
    key: string
): Promise<T | null> => {
    const cached = await getCache<T>(key);

    if (!cached) return null;

    const isValid = await validateCachedPublicBlogs(
        cached.data.map(blog => blog.id)
    );

    return isValid ? cached : null;
};
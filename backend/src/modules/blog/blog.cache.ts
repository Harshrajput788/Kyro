import { deleteCache } from "../../utils/cache.js";
import { prisma } from "../../config/db.js";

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
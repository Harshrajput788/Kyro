import { authorBlogSelect, buildBlogSort, buildCategoryFilter, buildTagFilter, privateBlogSelect, validateBlogsRelations } from "./blog.service.js";
import { validateRequest } from "../../utils/validateRequest.js";
import { generateSlug } from "../../utils/generateSlug.js";
import { ApiError } from "../../utils/ApiError.js";
import { Prisma } from "../../generated/prisma/client.js"
import { prisma } from "../../config/db.js"
import type { Context } from "hono";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { blogIdSchema, blogSlugSchema, createBlogSchema, getMyBlogsQuerySchema, getRelatedBlogsQuerySchema, getTrendingBlogsQuerySchema, updateBlogSchema } from "./blog.schema.js";
import { deleteFromCloudinary, uploadToCloudinary } from "../../utils/cloudinary.js";
import { CLOUDINARY_FOLDERS } from "../../config/cloudinary.js";
import { getCache, setCache } from "../../utils/cache.js";
import {
    BLOG_CACHE_KEYS,
    getBlogCacheVersion,
    getBlogListingCacheKey,
    getPublicBlogCache,
    invalidateBlogCache,
    invalidateBlogListings
} from "./blog.cache.js";
import { getBlogViewKey, reserveBlogView } from "./blogView.service.js"
import { getConnInfo } from "@hono/node-server/conninfo";
import { getBlogsQuerySchema } from "./blog.schema.js";
import { publicBlogSelect, publicBlogWhere, buildBlogSearchFilter } from "./blog.service.js";
import { getPagination, getPaginationMeta } from "../../utils/pagination.js";
import { redis } from "../../config/redis.js";

export const createBlog = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    console.log()

    const data = await validateRequest(c, createBlogSchema);

    await validateBlogsRelations(
        data.categoryId,
        data.tagIds
    )

    const { tagIds, ...blogData } = data;

    for (let attempt = 0; attempt < 3; attempt++) {
        const slug = await generateSlug(data.title);

        try {
            const blog = await prisma.blog.create({
                data: {
                    ...blogData,
                    authorId,
                    slug,
                    status: "DRAFT",

                    tags: {
                        create: tagIds.map((tagId) => ({
                            tagId
                        }))
                    }
                },
                include: {
                    category: {
                        select: {
                            id: true,
                            name: true,
                            slug: true
                        }
                    },
                    tags: {
                        include: {
                            tag: true
                        }
                    }
                }
            });

            await invalidateBlogListings();

            return c.json({
                success: true,
                message: "Blog draft created successfully",
                data: blog
            }, 201);
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2002" &&
                Array.isArray(error.meta?.target) &&
                error.meta.target.includes("slug")
            ) {
                continue;
            }

            throw error;
        }
    }
    throw new ApiError(409, "Unable to generate a unique blog slug")
}

export const getBlog = async (c: Context): Promise<Response> => {
    const result = blogSlugSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid blog slug");
    }

    const { slug } = result.data;

    const cacheKey = BLOG_CACHE_KEYS.PUBLIC(slug);

    const cachedBlog = await getCache(cacheKey);

    if (cachedBlog !== null) {
        const publicBlog = await prisma.blog.findUnique({
            where: { slug, ...publicBlogWhere },
            select: { id: true }
        });

        if (!publicBlog) {
            await invalidateBlogCache(slug);
            throw new ApiError(404, "Blog not found");
        }

        c.header("X-Cache", "HIT");

        return c.json({
            success: true,
            message: "Blog fetched successfully",
            data: cachedBlog
        }, 200);
    }

    const blog = await prisma.blog.findUnique({
        relationLoadStrategy: "join",
        where: {
            slug,
            status: "PUBLISHED",
            visibility: "PUBLIC",
            isDeleted: false
        },
        select: {
            id: true,
            title: true,
            slug: true,
            content: true,
            description: true,
            thumbnailUrl: true,
            views: true,
            publishedAt: true,
            createdAt: true,
            updatedAt: true,
            author: {
                select: {
                    id: true,
                    name: true,
                    username: true,
                    profile: {
                        select: {
                            avatarUrl: true,
                            bio: true
                        }
                    }
                }
            },
            category: {
                select: {
                    id: true,
                    name: true,
                    slug: true,
                }
            },
            tags: {
                select: {
                    tag: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                        }
                    }
                }
            }
        }
    });

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    const blogData = {
        ...blog,
        tags: blog.tags.map(({ tag }) => tag)
    };

    await setCache(cacheKey, blogData, 300);
    c.header("X-Cache", "MISS");

    return c.json({
        success: true,
        message: "Blog fetched successfully",
        data: blogData
    }, 200);

}

export const getBlogs = async (c: Context<AuthEnv>): Promise<Response> => {
    const result = getBlogsQuerySchema.safeParse(
        c.req.query()
    );

    if (!result.success) {
        throw new ApiError(400, "Invalid query parameters");
    }

    const version = await getBlogCacheVersion();

    const cacheKey = version
        ? getBlogListingCacheKey(
            version,
            "list",
            result.data
        )
        : null;

    if (cacheKey) {
        const cached = await getPublicBlogCache(cacheKey);

        if (cached) {
            c.header("X-Cache", "HIT");
            return c.json(cached, 200);
        }
    }

    const { page, limit, search, category, tags, sort } = result.data;

    const { skip, take } = getPagination({ page, limit });


    const where: Prisma.BlogWhereInput = {
        ...publicBlogWhere,
        ...buildBlogSearchFilter(search),
        ...buildCategoryFilter(category),
        ...buildTagFilter(tags),

    }

    const [blogs, total] = await Promise.all([
        prisma.blog.findMany({
            relationLoadStrategy: "join",
            where,
            select: publicBlogSelect,
            skip,
            take,
            orderBy: buildBlogSort(sort)
        }),
        prisma.blog.count({
            where,
        }),
    ]);

    const blogData = blogs.map((blog) => ({
        ...blog,
        tags: blog.tags.map(({ tag }) => tag)
    }))


    const response = {
        success: true,
        message: "Blogs fetched successfully",
        data: blogData,
        pagination: getPaginationMeta(page, limit, total)
    };

    if (cacheKey) {
        await setCache(cacheKey, response, 120);
    }

    c.header("X-Cache", cacheKey ? "MISS" : "BYPASS");

    return c.json(response, 200);
}

export const getBlogById = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const result = blogIdSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid blog ID");
    }

    const { id } = result.data;

    const blog = await prisma.blog.findUnique({
        relationLoadStrategy: "join",

        where: {
            id,
            authorId,
            isDeleted: false
        },

        select: authorBlogSelect
    });

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    const blogData = {
        ...blog,
        tags: blog.tags.map(({ tag }) => tag),
        tagIds: blog.tags.map(({ tag }) => tag.id)
    };

    c.header("Cache-Control", "private, no-store");

    return c.json({
        success: true,
        message: "Blog fetched successfully",
        data: blogData
    }, 200);

}

export const getMyBlogs = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const result = getMyBlogsQuerySchema.safeParse(
        c.req.query()
    )

    if (!result.success) {
        throw new ApiError(400, "Invalid query parameters");
    }

    const { page, limit, status, visibility, search, category, tags, sort } = result.data;

    const { skip, take } = getPagination({ page, limit });

    const where: Prisma.BlogWhereInput = {
        authorId,
        isDeleted: false,

        ...(status !== undefined && { status }),
        ...(visibility !== undefined && { visibility }),
        ...buildBlogSearchFilter(search),
        ...buildCategoryFilter(category),
        ...buildTagFilter(tags)
    }

    const [blogs, total] = await Promise.all([
        prisma.blog.findMany({
            relationLoadStrategy: "join",
            where,
            select: privateBlogSelect,
            skip,
            take,

            orderBy: buildBlogSort(sort, true)
        }),
        prisma.blog.count({
            where,
        })
    ])


    const blogData = blogs.map((blog) => ({
        ...blog,
        tags: blog.tags.map(({ tag }) => tag)
    }));


    c.header("Cache-Control", "private, no-store");

    return c.json({
        success: true,
        message: "Your blogs fetched successfully",
        data: blogData,

        pagination: getPaginationMeta(page, limit, total)
    }, 200);
}

export const getTreandingBlogs = async (c: Context<AuthEnv>): Promise<Response> => {
    const result = getTrendingBlogsQuerySchema.safeParse(c.req.query());

    if (!result.success) {
        throw new ApiError(400, "Invalid query parameters");
    }

    const { limit } = result.data;

    const sevenDaysAgo = new Date(
        Date.now() - 7 * 24 * 60 * 60 * 1000
    );

    const version = await getBlogCacheVersion();

    const cacheKey = version
        ? getBlogListingCacheKey(
            version,
            "trending",
            { limit }
        )
        : null;

    if (cacheKey) {
        const cached = await getPublicBlogCache(cacheKey);

        if (cached) {
            c.header("X-Cache", "HIT");
            return c.json(cached, 200);
        }
    }

    const blogs = await prisma.blog.findMany({
        relationLoadStrategy: "join",

        where: {
            ...publicBlogWhere,
            publishedAt: {
                gte: sevenDaysAgo
            }
        },

        select: publicBlogSelect,

        take: limit,

        orderBy: [
            { views: "desc" },
            { publishedAt: "desc" },
            { id: "desc" }
        ]
    });

    const blogData = blogs.map((blog) => ({
        ...blog,
        tags: blog.tags.map(({ tag }) => tag)
    }));

    const response = {
        success: true,
        message: "Trending blogs fetched successfully",
        data: blogData
    };

    if (cacheKey) await setCache(cacheKey, response, 120);
    c.header("X-Cache", cacheKey ? "MISS" : "BYPASS");
    return c.json(response, 200);
}

export const getRelatedBlogs = async (c: Context<AuthEnv>): Promise<Response> => {

    const slugResult = blogSlugSchema.safeParse(
        c.req.param()
    );

    if (!slugResult.success) {
        throw new ApiError(400, "Invalid blog slug");
    }

    const queryResult = getRelatedBlogsQuerySchema.safeParse(
        c.req.query()
    );

    if (!queryResult.success) {
        throw new ApiError(400, "Invalid query parameters");
    }

    const { slug } = slugResult.data;
    const { limit } = queryResult.data;

    const blog = await prisma.blog.findUnique({
        relationLoadStrategy: "join",

        where: {
            slug,
            ...publicBlogWhere
        },

        select: {
            id: true,
            categoryId: true,
            tags: {
                select: {
                    tagId: true
                }
            }
        }
    });

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    const version = await getBlogCacheVersion();
    const cacheKey = version
        ? getBlogListingCacheKey(version, "related", { slug, limit })
        : null;

    if (cacheKey) {
        const cached = await getPublicBlogCache(cacheKey);
        if (cached) {
            c.header("X-Cache", "HIT");
            return c.json(cached, 200);
        }
    }

    const tagIds = blog.tags.map(({ tagId }) => tagId);

    const relatedBlogs = await prisma.blog.findMany({
        relationLoadStrategy: "join",

        where: {
            ...publicBlogWhere,

            id: {
                not: blog.id
            },

            OR: [
                {
                    categoryId: blog.categoryId
                },
                {
                    tags: {
                        some: {
                            tagId: {
                                in: tagIds
                            }
                        }
                    }
                }
            ]
        },

        select: publicBlogSelect,

        take: limit,

        orderBy: [
            { views: "desc" },
            { publishedAt: "desc" },
            { id: "desc" }
        ]
    });

    const blogData = relatedBlogs.map((blog) => ({
        ...blog,
        tags: blog.tags.map(({ tag }) => tag)
    }));

    const response = {
        success: true,
        message: "Related blogs fetched successfully",
        data: blogData
    };

    if (cacheKey) await setCache(cacheKey, response, 300);
    c.header("X-Cache", cacheKey ? "MISS" : "BYPASS");
    return c.json(response, 200);
};

export const getMyBlogStats = async (c: Context<AuthEnv>) => {
    const user = c.get("user");
    const authorId = Number(user.sub);

    const where = {
        authorId,
        isDeleted: false,
    };

    const [totalBlogs, publishedBlogs, draftBlogs] = await Promise.all([
        prisma.blog.count({ where }),

        prisma.blog.count({
            where: {
                ...where,
                status: "PUBLISHED",
            },
        }),

        prisma.blog.count({
            where: {
                ...where,
                status: "DRAFT",
            },
        }),
    ]);

    return c.json({
        success: true,
        message: "Blog statistics fetched successfully",
        data: {
            totalBlogs,
            publishedBlogs,
            draftBlogs,
        },
    });
};

export const trackBlogView = async (c: Context<AuthEnv>): Promise<Response> => {
    const result = blogSlugSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid blog slug");
    }

    const { slug } = result.data;

    const blog = await prisma.blog.findUnique({
        where: {
            slug,
            ...publicBlogWhere
        },
        select: {
            id: true,
            views: true
        }
    });

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    const ip = getConnInfo(c).remote.address;

    if (!ip) {
        throw new ApiError(503, "Visitor identification unavailable");
    }

    const userAgent = c.req.header("User-Agent") ?? "unknown";

    const visitorId = `${ip}:${userAgent}`;

    const key = getBlogViewKey(blog.id, visitorId);

    const isNewView = await reserveBlogView(key);

    if (!isNewView) {
        return c.json({
            success: true,
            message: "View already recorded",
            data: {
                counted: false,
                views: blog.views
            }
        }, 200);
    }

    let updatedBlog;

    try {
        updatedBlog = await prisma.blog.update({
            where: {
                id: blog.id,
                ...publicBlogWhere
            },
            data: {
                views: {
                    increment: 1
                }
            },
            select: {
                views: true
            }
        });
    } catch (error) {
        await redis.del(key).catch(console.error);

        throw error;
    }

    await invalidateBlogCache(slug);

    return c.json({
        success: true,
        message: "View recorded successfully",
        data: {
            counted: true,
            views: updatedBlog.views
        }
    }, 200);

}

export const updateBlog = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const id = c.get("blogId");

    if (id === undefined) {
        throw new ApiError(500, "Blog ownership middleware is missing");
    }

    const data = await validateRequest(c, updateBlogSchema);

    const exitingBlog = await prisma.blog.findFirst({
        where: {
            id,
            authorId,
            isDeleted: false
        },
        select: {
            id: true,
            categoryId: true,
            status: true
        }
    })

    if (!exitingBlog) {
        throw new ApiError(404, "Blog not found");
    }

    const { tagIds, ...blogData } = data;

    if (exitingBlog.status === "PUBLISHED" && data.content !== undefined && !data.content.trim()) {
        throw new ApiError(400, "Published blog content cannot be empty");
    }

    if (data.categoryId !== undefined || data.tagIds !== undefined) {
        await validateBlogsRelations(data.categoryId ?? exitingBlog.categoryId,
            tagIds ?? [])
    }

    const blog = await prisma.blog.update({
        where: {
            id,
            authorId,
            isDeleted: false,
        },
        data: {
            ...blogData,
            ...(tagIds !== undefined && {
                tags: {
                    deleteMany: {},
                    create: tagIds.map((tagId) => ({
                        tagId
                    }))
                }
            })
        },
        include: {
            category: true,
            tags: {
                include: {
                    tag: true
                }
            }
        }
    })

    await Promise.all([
        invalidateBlogCache(blog.slug),
        invalidateBlogListings()
    ]);

    return c.json({
        message: "Blog updated successfully",
        data: blog
    }, 200);

}

export const deleteBlog = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const id = c.get("blogId");

    if (id === undefined) {
        throw new ApiError(500, "Blog ownership middleware is missing");
    }

    const blogs = await prisma.blog.updateManyAndReturn({
        where: {
            id,
            authorId,
            isDeleted: false
        },
        data: {
            isDeleted: true
        },
        select: {
            slug: true
        }
    });

    const blog = blogs[0];

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    await Promise.all([
        invalidateBlogCache(blog.slug),
        invalidateBlogListings()
    ]);

    return c.json({
        message: "Blog deleted successfully"
    }, 200)
}

export const publishBlog = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const id = c.get("blogId");

    if (id === undefined) {
        throw new ApiError(500, "Blog ownership middleware is missing");
    }

    const existingBlog = await prisma.blog.findFirst({
        where: {
            id,
            authorId,
            isDeleted: false
        },
        select: {
            status: true,
            content: true,
            publishedAt: true,
            updatedAt: true
        }
    });

    if (!existingBlog) {
        throw new ApiError(404, "Blog not found");
    }

    if (existingBlog.status === "PUBLISHED") {
        throw new ApiError(409, "Blog is already published");
    }

    if (!existingBlog.content.trim()) {
        throw new ApiError(400, "Blog content cannot be empty");
    }

    const blogs = await prisma.blog.updateManyAndReturn({
        where: {
            id,
            authorId,
            isDeleted: false,
            status: "DRAFT",
            updatedAt: existingBlog.updatedAt
        },
        data: {
            status: "PUBLISHED",
            publishedAt: existingBlog.publishedAt ?? new Date()
        },
        select: {
            slug: true,
        }
    })

    const blog = blogs[0];

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    await Promise.all([
        invalidateBlogCache(blog.slug),
        invalidateBlogListings()
    ]);

    return c.json({
        success: true,
        message: "Blog published successfully"
    }, 200);
}

export const unpublishBlog = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const result = blogIdSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid blog Id")
    }

    const { id } = result.data;

    const blogs = await prisma.blog.updateManyAndReturn({
        where: {
            id,
            authorId,
            isDeleted: false,
            status: "PUBLISHED"
        },
        data: {
            status: "DRAFT"
        }
    });

    const blog = blogs[0]

    if (!blog) {
        const existingBlog = await prisma.blog.findFirst({
            where: {
                id,
                authorId,
                isDeleted: false
            },
            select: {
                id: true
            }
        });

        if (!existingBlog) {
            throw new ApiError(404, "Blog not found");
        }

        throw new ApiError(409, "Blog is not published");
    }

    await Promise.all([
        invalidateBlogCache(blog.slug),
        invalidateBlogListings()
    ]);

    return c.json({
        success: true,
        message: "Blog unpublished successfully"
    }, 200);

}

export const uploadBlogThumbnail = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const file = c.get("file");

    if (!file) {
        throw new ApiError(400, "Thumbnail image is required");
    }

    const id = c.get("blogId");

    if (id === undefined) {
        throw new ApiError(500, "Blog ownership middleware is missing");
    }

    const existingBlog = await prisma.blog.findFirst({
        where: {
            id,
            authorId,
            isDeleted: false
        },
        select: {
            thumbnailPublicId: true
        }
    });

    if (!existingBlog) {
        throw new ApiError(404, "Blog not found");
    }

    const uploaded = await uploadToCloudinary(file, CLOUDINARY_FOLDERS.BLOG_THUMBNAIL);

    let updatedSlug: string;

    try {
        const updated = await prisma.blog.updateManyAndReturn({
            where: {
                id,
                authorId,
                isDeleted: false,
                thumbnailPublicId: existingBlog.thumbnailPublicId
            },
            data: {
                thumbnailUrl: uploaded.secure_url,
                thumbnailPublicId: uploaded.public_id
            },
            select: {
                slug: true
            }
        });

        const blog = updated[0];

        if (!blog) {
            throw new ApiError(404, "Blog not found");
        }

        updatedSlug = blog.slug;
    } catch (error) {
        try {
            await deleteFromCloudinary(uploaded.public_id);
        } catch (cleanupError) {
            console.error("Thumbnail cleanup failed:", cleanupError);
        }

        throw error;
    }

    await Promise.all([
        invalidateBlogCache(updatedSlug),
        invalidateBlogListings()
    ]);

    if (existingBlog.thumbnailPublicId) {
        try {
            await deleteFromCloudinary(
                existingBlog.thumbnailPublicId
            );
        } catch (error) {
            console.error("Old thumbnail cleanup failed:", error);
        }
    }

    return c.json({
        success: true,
        message: "Blog thumbnail uploaded successfully",
        data: {
            thumbnailUrl: uploaded.secure_url
        }
    }, 200);
}

export const deleteBlogThumbnail = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

    const id = c.get("blogId");

    if (id === undefined) {
        throw new ApiError(500, "Blog ownership middleware is missing");
    }

    const existingBlog = await prisma.blog.findFirst({
        where: {
            id,
            authorId,
            isDeleted: false
        },
        select: {
            thumbnailPublicId: true
        }
    });

    if (!existingBlog) {
        throw new ApiError(404, "Blog not found");
    }

    if (!existingBlog.thumbnailPublicId) {
        throw new ApiError(404, "Thumbnail not found");
    }

    const updated = await prisma.blog.updateManyAndReturn({
        where: {
            id,
            authorId,
            isDeleted: false,
            thumbnailPublicId: existingBlog.thumbnailPublicId
        },
        data: {
            thumbnailUrl: null,
            thumbnailPublicId: null
        },
        select: {
            slug: true,
        }
    });

    const blog = updated[0];

    if (!blog) {
        throw new ApiError(404, "Blog not found");
    }

    await Promise.all([
        invalidateBlogCache(blog.slug),
        invalidateBlogListings(),
    ]);

    try {
        await deleteFromCloudinary(
            existingBlog.thumbnailPublicId
        );
    } catch (error) {
        console.error("Thumbnail cleanup failed:", error);
    }

    return c.json({
        success: true,
        message: "Blog thumbnail deleted successfully"
    }, 200);
}
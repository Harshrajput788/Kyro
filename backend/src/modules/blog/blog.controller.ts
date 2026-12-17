import { validateBlogsRelations } from "./blog.service.js";
import { validateRequest } from "../../utils/validateRequest.js";
import { generateSlug } from "../../utils/generateSlug.js";
import { ApiError } from "../../utils/ApiError.js";
import { Prisma } from "../../generated/prisma/client.js"
import { prisma } from "../../config/db.js"
import type { Context } from "hono";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { blogIdSchema, blogSlugSchema, createBlogSchema, updateBlogSchema } from "./blog.schema.js";
import { deleteFromCloudinary, uploadToCloudinary } from "../../utils/cloudinary.js";
import { CLOUDINARY_FOLDERS } from "../../config/cloudinary.js";
import { getCache, setCache } from "../../utils/cache.js";
import {
    BLOG_CACHE_KEYS,
    invalidateBlogCache
} from "./blog.cache.js";

export const createBlog = async (c: Context<AuthEnv>): Promise<Response> => {
    const authorId = Number(c.get("user").sub);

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
        c.header("X-Cache", "HIT");

        return c.json({
            success: true,
            message: "Blog fetched successfully",
            data: cachedBlog
        }, 200);
    }

    const blog = await prisma.blog.findUnique({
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

    await setCache(cacheKey, blog, 300);

    c.header("X-Cache", "MISS");

    return c.json({
        message: "Blog feteched successfully",
        data: {
            ...blog,
            tags: blog.tags.map(({ tag }) => tag)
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

    await invalidateBlogCache(blog.slug);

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

    await invalidateBlogCache(blog.slug);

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

    await invalidateBlogCache(blog.slug);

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

    await invalidateBlogCache(blog.slug);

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

        await invalidateBlogCache(blog.slug);
    } catch (error) {
        try {
            await deleteFromCloudinary(uploaded.public_id);
        } catch (cleanupError) {
            console.error("Thumbnail cleanup failed:", cleanupError);
        }

        throw error;
    }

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

    await invalidateBlogCache(blog.slug);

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
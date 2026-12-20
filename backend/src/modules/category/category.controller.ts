import type { Context } from "hono";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { prisma } from "../../config/db.js"
import { ApiError } from "../../utils/ApiError.js";
import { validateRequest } from "../../utils/validateRequest.js";
import slugify from "slugify"
import { getCache, setCache } from "../../utils/cache.js";
import { invalidateCategoryCache, CATEGORY_CACHE_KEY } from "./category.cache.js";
import { createCategorySchema, updateCategorySchema, categoryIdSchema } from "./category.schema.js";
import { invalidateBlogsByCategory } from "../blog/blog.cache.js";

export const createCategory = async (c: Context<AuthEnv>) => {
    const { name } = await validateRequest(c, createCategorySchema);

    const slug = slugify(name, {
        lower: true,
        strict: true,
        trim: true
    })

    if (!slug) {
        throw new ApiError(400, "Invalid category name");
    }

    const category = await prisma.category.create({
        data: { name, slug },
    })

    await Promise.all([
        invalidateCategoryCache(),
        invalidateBlogsByCategory(category.id)
    ]);

    return c.json({
        success: true,
        message: "Category created successfully",
        data: category
    }, 201);
}

export const getCategories = async (c: Context<AuthEnv>) => {
    const cached = await getCache(CATEGORY_CACHE_KEY);

    if (cached !== null) {
        c.header("X-Cache", "HIT");

        return c.json({
            success: true,
            data: cached
        }, 200);
    }

    const categories = await prisma.category.findMany({
        orderBy: {
            name: "asc"
        }
    })

    await setCache(CATEGORY_CACHE_KEY, categories, 600);

    c.header("X-Cache", "MISS");

    return c.json({
        success: true,
        data: categories
    }, 200);
}

export const updateCategory = async (c: Context<AuthEnv>) => {
    const result = categoryIdSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid category ID");
    }

    const { id } = result.data;

    const { name } = await validateRequest(c, updateCategorySchema);

    const category = await prisma.category.update({
        where: { id },
        data: { name }
    });

    await Promise.all([
        invalidateCategoryCache(),
        invalidateBlogsByCategory(id)
    ]);

    return c.json({
        success: true,
        message: "Category updated successfully",
        data: category
    }, 200);
};

export const deleteCategory = async (c: Context<AuthEnv>) => {

    const result = categoryIdSchema.safeParse(c.req.param());

    if (!result.success) {
        throw new ApiError(400, "Invalid category ID");
    }

    const { id } = result.data;

    const category = await prisma.category.findUnique({
        where: { id },
        select: {
            id: true,
            _count: {
                select: {
                    blogs: true
                }
            }
        }
    });

    if (!category) {
        throw new ApiError(404, "Category not found");
    }

    if (category._count.blogs > 0) {
        throw new ApiError(
            409,
            "Cannot delete a category associated with blogs"
        );
    }

    await prisma.category.delete({
        where: { id }
    });

    await invalidateCategoryCache();

    return c.json({
        success: true,
        message: "Category deleted successfully"
    }, 200);
};
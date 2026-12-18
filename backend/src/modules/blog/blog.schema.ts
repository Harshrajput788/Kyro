import { z } from "zod";

export const createBlogSchema = z.object({
    title: z.string()
        .trim()
        .min(5, "Title must contain at least 5 characters")
        .max(200, "Title cannot exceed 200 characters"),

    content: z.string()
        .max(100000, "Content is too long")
        .default(""),

    description: z.string()
        .trim()
        .max(500, "Description cannot exceed 500 characters")
        .nullable()
        .optional(),

    categoryId: z.number()
        .int()
        .positive(),

    visibility: z.enum(["PUBLIC", "PRIVATE"])
        .default("PUBLIC"),

    tagIds: z.array(
        z.number().int().positive()
    )
        .max(10, "Maximum 10 tags are allowed")
        .refine(
            (ids) => new Set(ids).size === ids.length,
            { message: "Duplicate tags are not allowed" }
        )
        .default([])
}).strict();

export const updateBlogSchema = z.object({
    title: z.string()
        .trim()
        .min(5)
        .max(200)
        .optional(),

    content: z.string()
        .max(100000)
        .optional(),

    description: z.string()
        .trim()
        .max(500)
        .nullable()
        .optional(),

    categoryId: z.number()
        .int()
        .positive()
        .optional(),

    visibility: z.enum(["PUBLIC", "PRIVATE"])
        .optional(),

    tagIds: z.array(z.number().int().positive())
        .max(10)
        .refine(
            (ids) => new Set(ids).size === ids.length,
            { message: "Duplicate tags are not allowed" }
        )
        .optional()

}).strict().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided" }
);

export const blogIdSchema = z.object({
    id: z.string()
        .regex(/^[1-9]\d*$/, "Invalid blog ID")
        .transform(Number)
        .pipe(z.number().int().positive().max(2147483647))
});

export const blogSlugSchema = z.object({
    slug: z.string()
        .trim()
        .min(1)
        .max(250)
        .regex(
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
            "Invalid blog slug"
        )
});

const baseBlogQuerySchema = z.object({
    search: z.string()
        .trim()
        .max(100, "Search query is too long")
        .optional(),

    category: z.string()
        .trim()
        .min(1)
        .max(100)
        .optional(),

    tags: z.string()
        .max(500)
        .transform((value) => [
            ...new Set(
                value.split(",")
                    .map((tag) => tag.trim().toLowerCase())
                    .filter(Boolean)
            )
        ])
        .pipe(
            z.array(z.string().min(1).max(100))
                .max(10, "Maximum 10 tags are allowed")
        )
        .optional(),

    sort: z.enum([
        "latest",
        "oldest",
        "popular"
    ]).default("latest"),

    page: z.coerce.number()
        .int()
        .min(1)
        .max(1000)
        .default(1),

    limit: z.coerce.number()
        .int()
        .min(1)
        .max(50)
        .default(10)
}).strict();

export const getBlogsQuerySchema = baseBlogQuerySchema;

export const getMyBlogsQuerySchema = baseBlogQuerySchema.extend({
    status: z.enum([
        "DRAFT",
        "PUBLISHED"
    ]).optional(),

    visibility: z.enum([
        "PUBLIC",
        "PRIVATE"
    ]).optional()
});

export const getTrendingBlogsQuerySchema = z.object({
    limit: z.coerce.number()
        .int()
        .min(1)
        .max(20)
        .default(10)
}).strict();

export const getRelatedBlogsQuerySchema = z.object({
    limit: z.coerce.number()
        .int()
        .min(1)
        .max(20)
        .default(5)
}).strict();
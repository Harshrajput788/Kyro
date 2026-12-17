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
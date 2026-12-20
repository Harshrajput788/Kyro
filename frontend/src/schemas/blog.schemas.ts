import { z } from "zod";

export const createBlogSchema = z.object({
    title: z
        .string()
        .trim()
        .min(5, "Title must contain at least 5 characters")
        .max(150, "Title cannot exceed 150 characters"),

    description: z
        .string()
        .trim()
        .min(10, "Description must contain at least 10 characters")
        .max(300, "Description cannot exceed 300 characters"),

    content: z
        .string()
        .trim()
        .min(1, "Blog content is required")
        .max(100000, "Blog content is too long"),

    categoryId: z
        .number()
        .int()
        .positive("Please select a category"),

    tagIds: z
        .array(z.number().int().positive())
        .max(5, "You can select a maximum of 5 tags")
        .default([]),

    visibility: z
        .enum(["PUBLIC", "PRIVATE"])
        .default("PUBLIC")
});

export const updateBlogSchema = z.object({
    title: z
        .string()
        .trim()
        .min(5, "Title must contain at least 5 characters")
        .max(150, "Title cannot exceed 150 characters")
        .optional(),

    description: z
        .string()
        .trim()
        .min(10, "Description must contain at least 10 characters")
        .max(300, "Description cannot exceed 300 characters")
        .optional(),

    content: z
        .string()
        .trim()
        .min(1, "Blog content is required")
        .max(100000, "Blog content is too long")
        .optional(),

    categoryId: z
        .number()
        .int()
        .positive("Please select a valid category")
        .optional(),

    tagIds: z
        .array(z.number().int().positive())
        .max(5, "You can select a maximum of 5 tags")
        .optional(),

    visibility: z
        .enum(["PUBLIC", "PRIVATE"])
        .optional()
}).refine(
    (data) => Object.keys(data).length > 0,
    {
        message: "At least one field must be provided"
    }
);

export type UpdateBlogFormValues = z.infer<typeof updateBlogSchema>;

export type CreateBlogFormValues = z.infer<typeof createBlogSchema>;
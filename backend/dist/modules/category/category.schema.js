import { z } from "zod";
export const createCategorySchema = z.object({
    name: z.string().trim().min(2).max(50)
}).strict();
export const updateCategorySchema = createCategorySchema;
export const categoryIdSchema = z.object({
    id: z.string()
        .regex(/^[1-9]\d*$/)
        .transform(Number)
        .pipe(z.number().int().positive().max(2147483647))
});
//# sourceMappingURL=category.schema.js.map
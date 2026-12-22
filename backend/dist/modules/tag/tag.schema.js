import { z } from "zod";
export const createTagSchema = z.object({
    name: z.string().trim().min(2).max(30)
}).strict();
export const tagIdSchema = z.object({
    id: z.string()
        .regex(/^[1-9]\d*$/)
        .transform(Number)
        .pipe(z.number().int().positive().max(2147483647))
});
export const getTagsSchema = z.object({
    search: z.string().trim().max(50).optional(),
    page: z.coerce.number().int().positive().max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
});
//# sourceMappingURL=tag.schema.js.map
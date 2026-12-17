import type { z } from "zod";

import type {
    createBlogSchema,
    updateBlogSchema
} from "./blog.schema.js";

export type CreateBlogInput = z.infer<typeof createBlogSchema>;

export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;
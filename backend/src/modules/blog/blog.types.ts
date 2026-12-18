import type { z } from "zod";

import type {
    createBlogSchema,
    updateBlogSchema,
    getBlogsQuerySchema,
    getMyBlogsQuerySchema,
    getRelatedBlogsQuerySchema,
    getTrendingBlogsQuerySchema
} from "./blog.schema.js";

export type CreateBlogInput = z.infer<typeof createBlogSchema>;

export type UpdateBlogInput = z.infer<typeof updateBlogSchema>;

export type GetBlogsQuery =
    z.infer<typeof getBlogsQuerySchema>;

export type GetMyBlogsQuery =
    z.infer<typeof getMyBlogsQuerySchema>;

export type GetTrendingBlogsQuery =
    z.infer<typeof getTrendingBlogsQuerySchema>;

export type GetRelatedBlogsQuery =
    z.infer<typeof getRelatedBlogsQuerySchema>;
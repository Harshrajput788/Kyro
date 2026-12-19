import { api } from "@/config/axios";

import type {
    Blog,
    BlogFilters
} from "@/types/blog.types";

import type {
    PaginatedResponse,
    ApiResponse
} from "@/types/api.types";

export const blogService = {
    getBlogs: async (filters: BlogFilters,signal?: AbortSignal) => {
        const { data } = await api.get<PaginatedResponse<Blog>>(
            "/blog",
            {
                params: filters,
                signal
            }
        );

        return data;
    },

    getTrendingBlogs: async (limit = 5) => {
        const { data } = await api.get<ApiResponse<Blog[]>>(
            "/blog/trending",
            {
                params: { limit }
            }
        );

        return data.data ?? [];
    }
};
import { api } from "@/config/axios";

import type {
    Blog,
    BlogFilters,
} from "@/types/blog.types";

import { type CreateBlogFormValues, type UpdateBlogFormValues } from "@/schemas/blog.schemas";

import type {
    PaginatedResponse,
    ApiResponse
} from "@/types/api.types";

export interface MyBlogStats {
    totalBlogs: number;
    publishedBlogs: number;
    draftBlogs: number;
}

export const blogService = {
    getBlogs: async (filters: BlogFilters, signal?: AbortSignal) => {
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
    },

    createBlog: async (payload: CreateBlogFormValues) => {
        const { data } = await api.post<ApiResponse<Blog>>(
            "/blog",
            payload
        );

        return data.data;
    },

    updateBlog: async (id: number, payload: UpdateBlogFormValues) => {
        const { data } = await api.patch<ApiResponse<Blog>>(
            `/blog/${id}`,
            payload
        );

        return data.data;
    },

    getMyBlogStats: async () => {
        const { data } = await api.get<ApiResponse<MyBlogStats>>(
            "/blog/me/stats"
        );

        if (!data.data) {
            throw new Error("Failed to fetch blog statistics");
        }

        return data.data;
    },



    getMyBlogs: async (filters?: BlogFilters, signal?: AbortSignal) => {
        const { data } = await api.get<PaginatedResponse<Blog>>(
            "/blog/me",
            {
                params: filters,
                signal,
            }
        );

        return data;
    },

    getMyBlogById: async (id: number) => {
        const { data } = await api.get<ApiResponse<Blog>>(
            `/blog/me/${id}`
        );

        return data.data;
    },

    publishBlog: async (id: number) => {
        const { data } = await api.patch<ApiResponse<Blog>>(
            `/blog/${id}/publish`
        );

        return data.data;
    },

    unpublishBlog: async (id: number) => {
        const { data } = await api.patch<ApiResponse<Blog>>(
            `/blog/${id}/unpublish`
        );

        return data.data;
    },

    deleteBlog: async (id: number) => {
        const { data } = await api.delete<ApiResponse<Blog>>(
            `/blog/${id}`
        );

        return data.data;
    },
    uploadThumbnail: async (id: number, file: File) => {
        const formData = new FormData();
        formData.append("image", file);

        const { data } = await api.post<ApiResponse<Blog>>(
            `/blog/${id}/thumbnail`,
            formData
        );

        return data.data;
    },
};
import { api } from "@/config/axios";
import type { Category } from "@/types/blog.types";
import type { ApiResponse } from "@/types/api.types";

export const categoryService = {
    getCategories: async () => {
        const { data } = await api.get<ApiResponse<Category[]>>(
            "/category"
        );

        return data.data ?? [];
    },

    createCategory: async (name: string) => {
        const { data } = await api.post<ApiResponse<Category>>(
            "/category",
            { name }
        );

        return data.data;
    },

    updateCategory: async (id: number, name: string) => {
        const { data } = await api.patch<ApiResponse<Category>>(
            `/category/${id}`,
            { name }
        );

        return data.data;
    },

    deleteCategory: async (id: number) => {
        const { data } = await api.delete<ApiResponse<null>>(
            `/category/${id}`
        );

        return data;
    },
};
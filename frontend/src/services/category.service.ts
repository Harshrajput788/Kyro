import { api } from "@/config/axios";
import type { Category } from "@/types/blog.types";
import type { ApiResponse } from "@/types/api.types";

export const categoryService = {
    getCategories: async () => {
        const { data } = await api.get<ApiResponse<Category[]>>(
            "/category"
        );

        return data.data ?? [];
    }
};
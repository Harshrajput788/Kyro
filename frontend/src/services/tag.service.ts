import { api } from "@/config/axios";
import type { Tag } from "@/types/blog.types";
import type { ApiResponse } from "@/types/api.types";

export const tagService = {
    getTags: async (search?: string) => {
        const { data } = await api.get<ApiResponse<Tag[]>>("/tag", {
            params: {
                limit: 50,
                ...(search ? { search } : {}),
            },
        });

        return data.data ?? [];
    },

    createTag: async (name: string) => {
        const { data } = await api.post<ApiResponse<Tag>>("/tag", { name });

        return data.data;
    },

    deleteTag: async (id: number) => {
        const { data } = await api.delete<ApiResponse<null>>(`/tag/${id}`);

        return data;
    },
};
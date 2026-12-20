import { api } from "@/config/axios";
import type { Tag } from "@/types/blog.types";
import type { ApiResponse } from "@/types/api.types";

export const tagService = {
  getTags: async (search?: string) => {
    const { data } = await api.get<ApiResponse<Tag[]>>("/tag", {
      params: search ? { search } : undefined,
    });

    return data.data ?? [];
  },
};

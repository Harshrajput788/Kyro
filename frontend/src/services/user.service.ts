import { api } from "@/config/axios";

import type { UserSearchResponse } from "@/types/user.types";

export const userService = {
    async searchUsers(query: string, page = 1, limit = 10) {
        const response = await api.get<UserSearchResponse>(
            "/user/search",
            {
                params: { q: query, page, limit },
            }
        );

        return response.data;
    },
};
import { useQuery } from "@tanstack/react-query";

import { userService } from "@/services/user.service";

export const useUserSearch = (query: string, page = 1) => {
    return useQuery({
        queryKey: ["users", "search", query, page],
        queryFn: () => userService.searchUsers(query, page),
        enabled: query.trim().length >= 2,
        staleTime: 30_000,
        retry: 1,
    });
};
import {useQuery,keepPreviousData} from "@tanstack/react-query";

import { blogService } from "@/services/blog.service";
import type { BlogFilters } from "@/types/blog.types";

export const blogKeys = {
    all: ["blogs"] as const,

    lists: () => [...blogKeys.all, "list"] as const,

    list: (filters: BlogFilters) =>
        [...blogKeys.lists(), filters] as const,

    trending: (limit: number) =>
        [...blogKeys.all, "trending", limit] as const
};

export function useBlogs(filters: BlogFilters) {
    return useQuery({
        queryKey: blogKeys.list(filters),

        queryFn: ({ signal }) =>
            blogService.getBlogs(filters, signal),

        placeholderData: keepPreviousData,

        staleTime: 2 * 60 * 1000
    });
}

export function useTrendingBlogs(limit = 5) {
    return useQuery({
        queryKey: blogKeys.trending(limit),

        queryFn: () =>
            blogService.getTrendingBlogs(limit),

        staleTime: 2 * 60 * 1000
    });
}
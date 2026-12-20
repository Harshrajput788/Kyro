import { useQuery } from "@tanstack/react-query";
import { blogService } from "@/services/blog.service";
import type { BlogFilters } from "@/types/blog.types";

export const myBlogKeys = {
  all: ["my-blogs"] as const,
  list: (filters: BlogFilters) =>
    [...myBlogKeys.all, filters] as const,
};

export const useMyBlogs = (filters: BlogFilters) =>
  useQuery({
    queryKey: myBlogKeys.list(filters),
    queryFn: ({ signal }) => blogService.getMyBlogs(filters,signal),
    staleTime: 2 * 60 * 1000,
  });
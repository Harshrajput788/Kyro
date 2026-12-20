import { useQuery } from "@tanstack/react-query";
import { blogDetailsService } from "@/services/blogDetail.services";

export const blogDetailsKeys = {
  all: ["blog-details"] as const,
  detail: (slug: string) =>
    [...blogDetailsKeys.all, slug] as const,
  related: (slug: string) =>
    [...blogDetailsKeys.all, slug, "related"] as const,
};

export const useBlogDetails = (slug: string) =>
  useQuery({
    queryKey: blogDetailsKeys.detail(slug),
    queryFn: () => blogDetailsService.getBlogBySlug(slug),
    enabled: Boolean(slug),
    staleTime: 2 * 60 * 1000,
  });

export const useRelatedBlogs = (slug: string) =>
  useQuery({
    queryKey: blogDetailsKeys.related(slug),
    queryFn: () => blogDetailsService.getRelatedBlogs(slug),
    enabled: Boolean(slug),
    staleTime: 5 * 60 * 1000,
  });
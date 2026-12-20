import { useQuery } from "@tanstack/react-query";
import { blogService } from "@/services/blog.service";

export const useMyBlogStats = () =>
  useQuery({
    queryKey: ["my-blogs", "stats"],
    queryFn: blogService.getMyBlogStats,
    staleTime: 2 * 60 * 1000,
  });
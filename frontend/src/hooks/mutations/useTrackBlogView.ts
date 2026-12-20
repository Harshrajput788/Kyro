import { useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { blogDetailsService } from "@/services/blogDetail.services";
import { blogDetailsKeys } from "@/hooks/queries/useBlogDetails";

export const useTrackBlogView = (slug: string) => {
  const queryClient = useQueryClient();
  const trackedSlug = useRef<string | null>(null);

  const { mutate, isPending, isError } = useMutation({
    mutationFn: blogDetailsService.recordView,

    onSuccess: async (_, viewedSlug) => {
      await queryClient.invalidateQueries({
        queryKey: blogDetailsKeys.detail(viewedSlug),
      });
    },

    onError: (error) => {
      console.error("Failed to track blog view:", error);
    },
  });

  useEffect(() => {
    if (!slug || trackedSlug.current === slug) return;

    trackedSlug.current = slug;
    mutate(slug);
  }, [slug, mutate]);

  return { isPending, isError };
};
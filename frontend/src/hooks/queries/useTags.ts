import { useQuery } from "@tanstack/react-query";
import { tagService } from "@/services/tag.service";

export const tagKeys = {
  all: ["tags"] as const,
};

export const useTags = () =>
  useQuery({
    queryKey: tagKeys.all,
    queryFn: () => tagService.getTags(),
    staleTime: 5 * 60 * 1000,
  });
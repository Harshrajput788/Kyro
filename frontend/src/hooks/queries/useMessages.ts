import { useInfiniteQuery } from "@tanstack/react-query";
import { conversationService } from "@/services/conversation.service";

export const useMessages = (conversationId: number | null) => {
    return useInfiniteQuery({
        queryKey: ["messages", conversationId],

        queryFn: ({ pageParam, signal }) =>
            conversationService.getMessages(
                conversationId!,
                pageParam,
                30,
                signal
            ),

        initialPageParam: 1,

        getNextPageParam: (lastPage) =>
            lastPage.pagination.hasNextPage
                ? lastPage.pagination.nextPage
                : undefined,

        enabled: conversationId !== null,
        staleTime: 30 * 1000,
    });
};
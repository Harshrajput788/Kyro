import { useQuery } from "@tanstack/react-query";
import { conversationService } from "@/services/conversation.service";

export const useConversations = (page = 1, limit = 20) => {
    return useQuery({
        queryKey: ["conversations", page, limit],
        queryFn: ({ signal }) =>
            conversationService.getConversations(page, limit, signal),
        staleTime: 30 * 1000
    });
};
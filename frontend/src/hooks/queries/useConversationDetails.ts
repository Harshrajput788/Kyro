import { useQuery } from "@tanstack/react-query";
import { conversationService } from "@/services/conversation.service";

export const useConversationDetails = (conversationId: number | null) => {
    return useQuery({
        queryKey: ["conversation", conversationId],
        queryFn: () =>
            conversationService.getConversationById(conversationId!),
        enabled: conversationId !== null,
        staleTime: 30 * 1000
    });
};
import { api } from "@/config/axios";

import type {
    ApiResponse
} from "@/types/api.types";

import type {
    Conversation,
    ConversationListItem,
    CreateConversationPayload,
    ConversationPagination,
    MessagesResponse
} from "@/types/conversation.types";

interface ConversationsResponse {
    success: boolean;
    message: string;
    data: ConversationListItem[];
    pagination: ConversationPagination;
}

export const conversationService = {
    getConversations: async (
        page = 1,
        limit = 20,
        signal?: AbortSignal
    ) => {
        const { data } = await api.get<ConversationsResponse>(
            "/conversation",
            {
                params: { page, limit },
                signal
            }
        );

        return data;
    },

    getConversationById: async (id: number) => {
        const { data } = await api.get<ApiResponse<Conversation>>(
            `/conversation/${id}`
        );

        if (!data.data) {
            throw new Error("Failed to fetch conversation");
        }

        return data.data;
    },

    createConversation: async (payload: CreateConversationPayload) => {
        const { data } = await api.post<ApiResponse<Conversation>>(
            "/conversation",
            payload
        );

        if (!data.data) {
            throw new Error("Failed to create conversation");
        }

        return data.data;
    },
    getMessages: async (
        conversationId: number,
        page = 1,
        limit = 30,
        signal?: AbortSignal
    ) => {
        const { data } = await api.get<MessagesResponse>(
            `/conversation/${conversationId}/messages`,
            {
                params: { page, limit },
                signal,
            }
        );

        return data;
    },
};
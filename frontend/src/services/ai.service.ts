import { api } from "@/config/axios";

export interface ChatMessage {
    role: "user" | "model";
    content: string;
}

interface ChatResponse {
    success: boolean;
    message: string;
    data: {
        message: string;
    };
}

export const sendAIMessage = async (
    messages: ChatMessage[]
): Promise<string> => {
    const response = await api.post<ChatResponse>(
        "/ai/chat",
        { messages }
    );

    return response.data.data.message;
};
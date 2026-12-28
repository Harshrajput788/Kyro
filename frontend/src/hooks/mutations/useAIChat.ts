import { useMutation } from "@tanstack/react-query";

import {
    sendAIMessage,
    type ChatMessage,
} from "@/services/ai.service";

export const useAIChat = () => {
    return useMutation({
        mutationFn: (messages: ChatMessage[]) =>
            sendAIMessage(messages),
    });
};
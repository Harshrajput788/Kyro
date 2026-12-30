import { useEffect } from "react";
import { MessageCircle } from "lucide-react";

import { useConversations } from "@/hooks/queries/useConversation";
import { useSocket } from "@/provider/SocketProvider";

import ConversationItem from "@/components/chat/ConversationItem";

import type { ConversationListItem } from "@/types/conversation.types";

interface ConversationListProps {
    currentUserId: number;
    selectedConversationId: number | null;
    onSelect: (conversation: ConversationListItem) => void;
}

export default function ConversationList({
    currentUserId,
    selectedConversationId,
    onSelect,
}: ConversationListProps) {
    const { socket } = useSocket();
    const { data, isLoading, isError, refetch } = useConversations();
    const conversations = data?.data ?? [];

    // Fetch presence now and again after every reconnection
    useEffect(() => {
        const requestPresence = () => {
            data?.data.forEach((conversation) => {
                const other = conversation.members.find(
                    (member) => member.userId !== currentUserId
                );
                if (!other) return;

                socket.emit("presence:get", {
                    conversationId: conversation.id,
                    targetUserId: other.userId,
                });
            });
        };

        if (socket.connected) requestPresence();
        socket.on("connect", requestPresence);

        return () => {
            socket.off("connect", requestPresence);
        };
    }, [socket, data, currentUserId]);

    if (isLoading) {
        return (
            <div className="space-y-2 p-2">
                {[1, 2, 3, 4, 5].map((item) => (
                    <div key={item} className="h-16 animate-pulse rounded-xl bg-muted" />
                ))}
            </div>
        );
    }

    if (isError) {
        return (
            <div className="p-6 text-center">
                <p className="text-sm text-destructive">Failed to load conversations.</p>
                <button onClick={() => refetch()} className="mt-3 text-sm font-medium underline">
                    Try again
                </button>
            </div>
        );
    }

    if (conversations.length === 0) {
        return (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                <MessageCircle className="mb-3 size-8 text-muted-foreground" />
                <p className="font-semibold">No conversations yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    Start a new chat to see it here.
                </p>
            </div>
        );
    }

    return (
        <div className="h-full space-y-1 overflow-y-auto p-2">
            {conversations.map((conversation) => (
                <ConversationItem
                    key={conversation.id}
                    conversation={conversation}
                    currentUserId={currentUserId}
                    isSelected={selectedConversationId === conversation.id}
                    onSelect={() => onSelect(conversation)}
                />
            ))}
        </div>
    );
}
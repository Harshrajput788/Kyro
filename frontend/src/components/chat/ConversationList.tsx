import { MessageCircle, RefreshCw } from "lucide-react";

import { useConversations } from "@/hooks/queries/useConversation";
import ConversationItem from "@/components/chat/ConversationItem";

interface ConversationListProps {
    currentUserId: number;
    selectedConversationId: number | null;
    onSelect: (conversationId: number) => void;
}

export default function ConversationList({
    currentUserId,
    selectedConversationId,
    onSelect,
}: ConversationListProps) {
    const {
        data,
        isLoading,
        isError,
        isFetching,
        refetch,
    } = useConversations();

    const conversations = data?.data ?? [];

    if (isLoading) {
        return (
            <div className="space-y-3 p-3">
                {[1, 2, 3, 4].map((item) => (
                    <div
                        key={item}
                        className="h-16 animate-pulse rounded-xl bg-muted"
                    />
                ))}
            </div>
        );
    }

    if (isError) {
        return (
            <div className="p-6 text-center">
                <p className="text-sm text-destructive">
                    Failed to load conversations.
                </p>

                <button
                    onClick={() => refetch()}
                    className="mt-3 text-sm font-medium text-primary"
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <section className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b p-4">
                <div>
                    <h2 className="text-lg font-bold">Messages</h2>
                    <p className="text-xs text-muted-foreground">
                        Your conversations
                    </p>
                </div>

                {isFetching && (
                    <RefreshCw
                        size={16}
                        className="animate-spin text-muted-foreground"
                    />
                )}
            </div>

            {conversations.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                    <MessageCircle
                        size={40}
                        className="mb-3 text-muted-foreground"
                    />

                    <h3 className="font-semibold">
                        No conversations yet
                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">
                        Start a conversation with someone to see your messages here.
                    </p>
                </div>
            ) : (
                <div className="flex-1 overflow-y-auto">
                    {conversations.map((conversation) => (
                        <ConversationItem
                            key={conversation.id}
                            conversation={conversation}
                            currentUserId={currentUserId}
                            isSelected={selectedConversationId === conversation.id}
                            onSelect={onSelect}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
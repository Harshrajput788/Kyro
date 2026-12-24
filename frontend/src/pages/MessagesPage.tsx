import { useState } from "react";
import { ArrowLeft, MessageCircle, Plus } from "lucide-react";

import { useAppSelector } from "@/store/hook";
import { api } from "@/config/axios";

import ConversationList from "@/components/chat/ConversationList";
import ChatWindow from "@/components/chat/ChatWindows";
import NewChatDialog from "@/components/chat/NewChatDialog";

import type { ConversationListItem } from "@/types/conversation.types";
import type { SearchUser } from "@/types/user.types";

interface CreateConversationResponse {
    success: boolean;
    data: ConversationListItem;
}

export default function MessagesPage() {
    const user = useAppSelector((state) => state.auth.user);

    const [selectedConversation, setSelectedConversation] =
        useState<ConversationListItem | null>(null);

    const [showChat, setShowChat] = useState(false);
    const [showNewChat, setShowNewChat] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    if (!user) return null;

    const handleSelectConversation = (
        conversation: ConversationListItem
    ) => {
        setSelectedConversation(conversation);
        setShowChat(true);
    };

    const handleSelectUser = async (selectedUser: SearchUser) => {
    try {
        setIsCreating(true);

        const response = await api.post<CreateConversationResponse>(
            "/conversation",
            {
                userId: selectedUser.id,
            }
        );

        console.log("Conversation response:", response.data);

        setShowNewChat(false);
    } catch (error) {
        console.error("Create conversation error:", error);
    } finally {
        setIsCreating(false);
    }
};

    const otherMember = selectedConversation?.members.find(
        (member) => member.userId !== user.id
    );

    return (
        <div className="mx-auto max-w-7xl px-4 py-6">
            <div className="h-[calc(100vh-120px)] min-h-125 overflow-hidden rounded-xl border bg-background">
                <div className="grid h-full grid-cols-1 md:grid-cols-[320px_1fr]">
                    <aside
                        className={`flex h-full min-h-0 flex-col border-r ${showChat ? "hidden md:flex" : "flex"
                            }`}
                    >
                        <div className="flex items-center justify-between border-b p-4">
                            <h2 className="font-semibold">Messages</h2>

                            <button
                                onClick={() => setShowNewChat(true)}
                                className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground hover:opacity-90"
                            >
                                <Plus size={16} />
                                New Chat
                            </button>
                        </div>

                        <div className="min-h-0 flex-1">
                            <ConversationList
                                currentUserId={user.id}
                                selectedConversationId={
                                    selectedConversation?.id ?? null
                                }
                                onSelect={handleSelectConversation}
                            />
                        </div>
                    </aside>

                    <main
                        className={`h-full min-h-0 ${showChat ? "block" : "hidden md:block"
                            }`}
                    >
                        {selectedConversation && otherMember ? (
                            <div className="flex h-full min-h-0 flex-col">
                                <button
                                    onClick={() => setShowChat(false)}
                                    className="flex items-center gap-2 border-b px-4 py-3 text-sm text-muted-foreground hover:text-foreground md:hidden"
                                >
                                    <ArrowLeft size={16} />
                                    Back to conversations
                                </button>

                                <div className="min-h-0 flex-1">
                                    <ChatWindow
                                        conversationId={selectedConversation.id}
                                        currentUserId={user.id}
                                        otherUserId={otherMember.userId}
                                        otherUserName={otherMember.user.name}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                                <MessageCircle
                                    size={48}
                                    className="mb-4 text-muted-foreground"
                                />

                                <h2 className="text-lg font-semibold">
                                    Your Messages
                                </h2>

                                <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                                    Select a conversation or start a new chat.
                                </p>
                            </div>
                        )}
                    </main>
                </div>
            </div>

            <NewChatDialog
                open={showNewChat}
                onClose={() => setShowNewChat(false)}
                onSelectUser={handleSelectUser}
            />

            {isCreating && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30">
                    <div className="rounded-lg bg-background px-5 py-3 text-sm shadow-lg">
                        Creating conversation...
                    </div>
                </div>
            )}
        </div>
    );
}
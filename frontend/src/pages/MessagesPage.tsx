import { useState } from "react";
import { ArrowLeft, MessageCircle, Plus } from "lucide-react";

import { useAppSelector } from "@/store/hook";
import { api } from "@/config/axios";
import { getApiError } from "@/utils/getApiError";

import { Button } from "@/components/ui/button";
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
    const [createError, setCreateError] = useState("");

    if (!user) return null;

    const handleSelectConversation = (conversation: ConversationListItem) => {
        setSelectedConversation(conversation);
        setShowChat(true);
    };

    const handleSelectUser = async (selectedUser: SearchUser) => {
        try {
            setIsCreating(true);
            setCreateError("");

            const response = await api.post<CreateConversationResponse>(
                "/conversation",
                { userId: selectedUser.id }
            );

            setShowNewChat(false);

            // Open the new chat if the response includes its members
            if (response.data.data?.members) {
                handleSelectConversation(response.data.data);
            }
        } catch (error) {
            setShowNewChat(false);
            setCreateError(getApiError(error));
        } finally {
            setIsCreating(false);
        }
    };

    const otherMember = selectedConversation?.members.find(
        (member) => member.userId !== user.id
    );

    return (
        <div className="mx-auto flex h-[calc(100dvh-80px)] min-h-125 max-w-7xl gap-6 px-4 py-4 md:px-6">
            <aside
                className={`min-h-0 w-full flex-col md:flex md:w-80 md:shrink-0 ${
                    showChat ? "hidden" : "flex"
                }`}
            >
                <div className="flex items-center justify-between pb-4">
                    <h1 className="text-3xl font-semibold tracking-tighter">
                        Messages
                    </h1>

                    <Button
                        size="icon"
                        className="rounded-full"
                        aria-label="New chat"
                        title="New chat"
                        onClick={() => setShowNewChat(true)}
                    >
                        <Plus className="size-5" />
                    </Button>
                </div>

                {createError && (
                    <p role="alert" className="mb-3 text-sm text-destructive">
                        {createError}
                    </p>
                )}

                <div className="min-h-0 flex-1 overflow-hidden rounded-2xl bg-muted/50">
                    <ConversationList
                        currentUserId={user.id}
                        selectedConversationId={selectedConversation?.id ?? null}
                        onSelect={handleSelectConversation}
                    />
                </div>
            </aside>

            <main
                className={`min-h-0 min-w-0 flex-1 overflow-hidden rounded-2xl border bg-card md:block ${
                    showChat ? "block" : "hidden"
                }`}
            >
                {selectedConversation && otherMember ? (
                    <div className="flex h-full min-h-0 flex-col">
                        <button
                            type="button"
                            onClick={() => setShowChat(false)}
                            className="flex items-center gap-2 border-b px-4 py-3 text-sm text-muted-foreground hover:text-foreground md:hidden"
                        >
                            <ArrowLeft className="size-4" />
                            All messages
                        </button>

                        <div className="min-h-0 flex-1">
                            {/* key resets drafts and scroll when switching chats */}
                            <ChatWindow
                                key={selectedConversation.id}
                                conversationId={selectedConversation.id}
                                currentUserId={user.id}
                                otherUserId={otherMember.userId}
                                otherUserName={otherMember.user.name}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                        <div className="mb-5 rounded-full bg-muted p-5">
                            <MessageCircle className="size-8" />
                        </div>
                        <h2 className="text-2xl font-semibold tracking-tight">
                            Pick up a conversation
                        </h2>
                        <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                            Choose a chat from the list, or start one with
                            someone new.
                        </p>
                        <Button className="mt-5" onClick={() => setShowNewChat(true)}>
                            Start a new chat
                        </Button>
                    </div>
                )}
            </main>

            <NewChatDialog
                open={showNewChat}
                onClose={() => setShowNewChat(false)}
                onSelectUser={handleSelectUser}
            />

            {isCreating && (
                <div
                    role="status"
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30"
                >
                    <div className="rounded-full bg-background px-5 py-3 text-sm shadow-lg">
                        Creating conversation...
                    </div>
                </div>
            )}
        </div>
    );
}
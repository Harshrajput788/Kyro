import { useState } from "react";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { useAppSelector } from "@/store/hook";

import ConversationList from "@/components/chat/ConversationList";
import ChatWindow from "@/components/chat/ChatWindows";

import type { ConversationListItem } from "@/types/conversation.types";

export default function MessagesPage() {
    const user = useAppSelector((state) => state.auth.user);

    const [selectedConversation, setSelectedConversation] =
        useState<ConversationListItem | null>(null);

    const [showChat, setShowChat] = useState(false);

    if (!user) return null;

    const handleSelectConversation = (
        conversation: ConversationListItem
    ) => {
        setSelectedConversation(conversation);
        setShowChat(true);
    };

    const otherMember = selectedConversation?.members.find(
        (member) => member.userId !== user.id
    );

    return (
        <div className="mx-auto max-w-7xl px-4 py-6">
            <div className="h-[calc(100vh-120px)] min-h-125 overflow-hidden rounded-xl border bg-background">
                <div className="grid h-full grid-cols-1 md:grid-cols-[320px_1fr]">
                    <aside
                        className={`h-full min-h-0 border-r ${
                            showChat ? "hidden md:block" : "block"
                        }`}
                    >
                        <ConversationList
                            currentUserId={user.id}
                            selectedConversationId={
                                selectedConversation?.id ?? null
                            }
                            onSelect={handleSelectConversation}
                        />
                    </aside>

                    <main
                        className={`h-full min-h-0 ${
                            showChat ? "block" : "hidden md:block"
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
                                    Select a conversation to start messaging.
                                </p>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
}
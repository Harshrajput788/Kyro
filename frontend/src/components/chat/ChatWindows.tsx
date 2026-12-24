import { useEffect, useState } from "react";
import {
    useQueryClient,
    type InfiniteData,
} from "@tanstack/react-query";
import {
    MessageCircle,
    Loader2,
    Circle,
    Phone,
    Video,
} from "lucide-react";

import { useSocket } from "@/provider/SocketProvider";
import { useMessages } from "@/hooks/queries/useMessages";
import { useInitiateCall } from "@/hooks/mutations/useInitiateCall";

import type {
    Message,
    MessagesResponse,
} from "@/types/conversation.types";

import MessageList from "./MessageList";
import MessageInput from "./MessageInput";

interface ChatWindowProps {
    conversationId: number;
    currentUserId: number;
    otherUserId: number;
    otherUserName: string;
}

interface MessageStatusEvent {
    conversationId: number;
    userId: string;
    status: "DELIVERED" | "READ";
    updatedCount: number;
}

interface MessageErrorEvent {
    clientMessageId?: string;
    message: string;
}

export default function ChatWindow({
    conversationId,
    currentUserId,
    otherUserId,
    otherUserName,
}: ChatWindowProps) {
    const {
        socket,
        getUserPresence,
    } = useSocket();

    const { initiateCall } = useInitiateCall();

    const queryClient = useQueryClient();

    const [sending, setSending] = useState(false);
    const [sendError, setSendError] = useState<string | null>(null);

    const {
        data,
        isLoading,
        isError,
        refetch,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useMessages(conversationId);

    const userPresence = getUserPresence(otherUserId);

    useEffect(() => {
        const requestPresence = () => {
            socket.emit("presence:get", {
                conversationId,
                targetUserId: otherUserId,
            });
        };

        const joinConversation = () => {
            socket.emit("conversation:join", {
                conversationId,
            });

            requestPresence();
        };

        const handleConversationJoined = async (data: {
            conversationId: number;
        }) => {
            if (data.conversationId !== conversationId) return;

            socket.emit("conversation:read", {
                conversationId,
            });

            await refetch();
        };

        const handleNewMessage = (message: Message) => {
            if (message.conversationId !== conversationId) return;

            queryClient.setQueryData<
                InfiniteData<MessagesResponse, number>
            >(
                ["messages", conversationId],
                (current) => {
                    if (!current || current.pages.length === 0) {
                        return current;
                    }

                    const exists = current.pages.some((page) =>
                        page.data.some(
                            (item) =>
                                item.id === message.id ||
                                (
                                    item.clientMessageId &&
                                    item.clientMessageId ===
                                    message.clientMessageId
                                )
                        )
                    );

                    if (exists) {
                        return {
                            ...current,
                            pages: current.pages.map((page) => ({
                                ...page,
                                data: page.data.map((item) =>
                                    item.clientMessageId ===
                                    message.clientMessageId
                                        ? message
                                        : item
                                ),
                            })),
                        };
                    }

                    const pages = [...current.pages];

                    pages[0] = {
                        ...pages[0],
                        data: [...pages[0].data, message],
                    };

                    return {
                        ...current,
                        pages,
                    };
                }
            );

            queryClient.invalidateQueries({
                queryKey: ["conversations"],
            });

            if (message.senderId !== currentUserId) {
                socket.emit("conversation:read", {
                    conversationId,
                });
            } else {
                setSending(false);
                setSendError(null);
            }
        };

        const handleMessageStatus = (data: MessageStatusEvent) => {
            if (data.conversationId !== conversationId) return;

            queryClient.setQueryData<
                InfiniteData<MessagesResponse, number>
            >(
                ["messages", conversationId],
                (current) => {
                    if (!current) return current;

                    return {
                        ...current,
                        pages: current.pages.map((page) => ({
                            ...page,
                            data: page.data.map((message) => {
                                if (
                                    message.senderId === Number(data.userId)
                                ) {
                                    return message;
                                }

                                return {
                                    ...message,
                                    status: data.status,
                                };
                            }),
                        })),
                    };
                }
            );
        };

        const handleMessageError = (error: MessageErrorEvent) => {
            if (error.clientMessageId) {
                queryClient.setQueryData<
                    InfiniteData<MessagesResponse, number>
                >(
                    ["messages", conversationId],
                    (current) => {
                        if (!current) return current;

                        return {
                            ...current,
                            pages: current.pages.map((page) => ({
                                ...page,
                                data: page.data.map((message) =>
                                    message.clientMessageId ===
                                    error.clientMessageId
                                        ? {
                                            ...message,
                                            deliveryState: "FAILED",
                                        }
                                        : message
                                ),
                            })),
                        };
                    }
                );
            }

            setSending(false);
            setSendError(error.message);
        };

        socket.on("connect", joinConversation);
        socket.on("conversation:joined", handleConversationJoined);
        socket.on("message:new", handleNewMessage);
        socket.on("message:status", handleMessageStatus);
        socket.on("message:error", handleMessageError);

        if (socket.connected) {
            joinConversation();
        }

        return () => {
            socket.off("connect", joinConversation);
            socket.off("conversation:joined", handleConversationJoined);
            socket.off("message:new", handleNewMessage);
            socket.off("message:status", handleMessageStatus);
            socket.off("message:error", handleMessageError);

            if (socket.connected) {
                socket.emit("conversation:leave", {
                    conversationId,
                });
            }
        };
    }, [
        socket,
        conversationId,
        currentUserId,
        otherUserId,
        queryClient,
        refetch,
    ]);

    const handleSendMessage = (content: string) => {
        if (!socket.connected || sending) {
            setSendError(
                "Connection unavailable. Please try again."
            );
            return;
        }

        const clientMessageId = crypto.randomUUID();

        const temporaryMessage: Message = {
            id: -Date.now(),
            conversationId,
            senderId: currentUserId,
            clientMessageId,
            content,
            type: "TEXT",
            status: "SENT",
            createdAt: new Date().toISOString(),
        };

        queryClient.setQueryData<
            InfiniteData<MessagesResponse, number>
        >(
            ["messages", conversationId],
            (current) => {
                if (!current || current.pages.length === 0) {
                    return current;
                }

                const pages = [...current.pages];

                pages[0] = {
                    ...pages[0],
                    data: [
                        ...pages[0].data,
                        temporaryMessage,
                    ],
                };

                return {
                    ...current,
                    pages,
                };
            }
        );

        setSending(true);
        setSendError(null);

        socket.emit("message:send", {
            conversationId,
            content,
            clientMessageId,
        });
    };

    const handleRetryMessage = (message: Message) => {
        if (!message.clientMessageId) {
            setSendError("Cannot retry this message.");
            return;
        }

        if (!socket.connected || sending) {
            setSendError(
                "Connection unavailable. Please try again."
            );
            return;
        }

        queryClient.setQueryData<
            InfiniteData<MessagesResponse, number>
        >(
            ["messages", conversationId],
            (current) => {
                if (!current) return current;

                return {
                    ...current,
                    pages: current.pages.map((page) => ({
                        ...page,
                        data: page.data.map((item) =>
                            item.clientMessageId ===
                            message.clientMessageId
                                ? {
                                    ...item,
                                    deliveryState: undefined,
                                }
                                : item
                        ),
                    })),
                };
            }
        );

        setSending(true);
        setSendError(null);

        socket.emit("message:send", {
            conversationId,
            content: message.content,
            clientMessageId: message.clientMessageId,
        });
    };

    const formatLastSeen = (timestamp: number) => {
        const date = new Date(timestamp);
        const now = new Date();

        const isToday =
            date.toDateString() === now.toDateString();

        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);

        const isYesterday =
            date.toDateString() === yesterday.toDateString();

        if (isToday) {
            return `Last seen today at ${date.toLocaleTimeString(
                [],
                {
                    hour: "2-digit",
                    minute: "2-digit",
                }
            )}`;
        }

        if (isYesterday) {
            return `Last seen yesterday at ${date.toLocaleTimeString(
                [],
                {
                    hour: "2-digit",
                    minute: "2-digit",
                }
            )}`;
        }

        return `Last seen ${date.toLocaleDateString([], {
            day: "numeric",
            month: "short",
            year: "numeric",
        })}`;
    };

    const getPresenceLabel = () => {
        if (userPresence.isOnline === true) {
            return "Online";
        }

        if (userPresence.isOnline === null) {
            return "Checking status...";
        }

        if (userPresence.lastSeen) {
            return formatLastSeen(userPresence.lastSeen);
        }

        return "Offline";
    };

    const messages =
        data?.pages
            .slice()
            .reverse()
            .flatMap((page) => page.data) ?? [];

    return (
        <section className="flex h-full min-h-0 flex-col bg-background">
            {/* Chat Header */}
            <div className="flex items-center justify-between gap-3 border-b p-4">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                        <MessageCircle size={20} />
                    </div>

                    <div className="min-w-0">
                        <h2 className="truncate font-semibold">
                            {otherUserName}
                        </h2>

                        <div className="flex items-center gap-1.5">
                            {userPresence.isOnline === true && (
                                <Circle
                                    size={8}
                                    className="fill-green-500 text-green-500"
                                />
                            )}

                            <p
                                className={`text-xs ${
                                    userPresence.isOnline === true
                                        ? "text-green-500"
                                        : "text-muted-foreground"
                                }`}
                            >
                                {getPresenceLabel()}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Call Actions */}
                <div className="flex shrink-0 items-center gap-2">
                    <button
                        type="button"
                        title="Audio call"
                        aria-label="Start audio call"
                        disabled={!socket.connected}
                        onClick={() =>
                            initiateCall({
                                conversationId,
                                receiverId: otherUserId,
                                callType: "AUDIO",
                            })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Phone size={18} />
                    </button>

                    <button
                        type="button"
                        title="Video call"
                        aria-label="Start video call"
                        disabled={!socket.connected}
                        onClick={() =>
                            initiateCall({
                                conversationId,
                                receiverId: otherUserId,
                                callType: "VIDEO",
                            })
                        }
                        className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Video size={19} />
                    </button>
                </div>
            </div>

            {/* Messages */}
            {isError ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3">
                    <p className="text-sm text-destructive">
                        Failed to load messages.
                    </p>

                    <button
                        onClick={() => refetch()}
                        className="text-sm font-medium text-primary"
                    >
                        Try Again
                    </button>
                </div>
            ) : (
                <>
                    {hasNextPage && (
                        <div className="border-b p-2 text-center">
                            <button
                                onClick={() => fetchNextPage()}
                                disabled={isFetchingNextPage}
                                className="text-xs font-medium text-primary disabled:opacity-50"
                            >
                                {isFetchingNextPage
                                    ? "Loading older messages..."
                                    : "Load older messages"}
                            </button>
                        </div>
                    )}

                    <MessageList
                        messages={messages}
                        currentUserId={currentUserId}
                        isLoading={isLoading}
                        onRetry={handleRetryMessage}
                    />
                </>
            )}

            {sendError && (
                <div className="border-t border-destructive/20 bg-destructive/5 px-4 py-2 text-xs text-destructive">
                    {sendError}
                </div>
            )}

            <MessageInput
                onSend={handleSendMessage}
                disabled={sending || !socket.connected}
            />

            {sending && (
                <div className="flex items-center gap-2 px-4 pb-2 text-xs text-muted-foreground">
                    <Loader2
                        size={12}
                        className="animate-spin"
                    />
                    Sending message...
                </div>
            )}
        </section>
    );
}
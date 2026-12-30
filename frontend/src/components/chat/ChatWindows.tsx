import { useEffect, useState } from "react";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { Loader2, Phone, Video } from "lucide-react";

import { useSocket } from "@/provider/SocketProvider";
import { useMessages } from "@/hooks/queries/useMessages";
import { useInitiateCall } from "@/hooks/mutations/useInitiateCall";

import type { Message, MessagesResponse } from "@/types/conversation.types";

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

type MessagesCache = InfiniteData<MessagesResponse, number>;

export default function ChatWindow({
    conversationId,
    currentUserId,
    otherUserId,
    otherUserName,
}: ChatWindowProps) {
    const { socket, getUserPresence } = useSocket();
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
        const joinConversation = () => {
            socket.emit("conversation:join", { conversationId });
            socket.emit("presence:get", {
                conversationId,
                targetUserId: otherUserId,
            });
        };

        const handleConversationJoined = async (data: { conversationId: number }) => {
            if (data.conversationId !== conversationId) return;

            socket.emit("conversation:read", { conversationId });
            await refetch();
        };

        const handleNewMessage = (message: Message) => {
            if (message.conversationId !== conversationId) return;

            queryClient.setQueryData<MessagesCache>(
                ["messages", conversationId],
                (current) => {
                    if (!current || current.pages.length === 0) return current;

                    const exists = current.pages.some((page) =>
                        page.data.some(
                            (item) =>
                                item.id === message.id ||
                                (item.clientMessageId &&
                                    item.clientMessageId === message.clientMessageId)
                        )
                    );

                    if (exists) {
                        return {
                            ...current,
                            pages: current.pages.map((page) => ({
                                ...page,
                                data: page.data.map((item) =>
                                    item.clientMessageId === message.clientMessageId
                                        ? message
                                        : item
                                ),
                            })),
                        };
                    }

                    const pages = [...current.pages];
                    pages[0] = { ...pages[0], data: [...pages[0].data, message] };

                    return { ...current, pages };
                }
            );

            queryClient.invalidateQueries({ queryKey: ["conversations"] });

            if (message.senderId !== currentUserId) {
                socket.emit("conversation:read", { conversationId });
            } else {
                setSending(false);
                setSendError(null);
            }
        };

        const handleMessageStatus = (data: MessageStatusEvent) => {
            if (data.conversationId !== conversationId) return;

            queryClient.setQueryData<MessagesCache>(
                ["messages", conversationId],
                (current) => {
                    if (!current) return current;

                    return {
                        ...current,
                        pages: current.pages.map((page) => ({
                            ...page,
                            data: page.data.map((message) =>
                                message.senderId === Number(data.userId)
                                    ? message
                                    : { ...message, status: data.status }
                            ),
                        })),
                    };
                }
            );
        };

        const handleMessageError = (error: MessageErrorEvent) => {
            if (error.clientMessageId) {
                queryClient.setQueryData<MessagesCache>(
                    ["messages", conversationId],
                    (current) => {
                        if (!current) return current;

                        return {
                            ...current,
                            pages: current.pages.map((page) => ({
                                ...page,
                                data: page.data.map((message) =>
                                    message.clientMessageId === error.clientMessageId
                                        ? { ...message, deliveryState: "FAILED" }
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

        if (socket.connected) joinConversation();

        return () => {
            socket.off("connect", joinConversation);
            socket.off("conversation:joined", handleConversationJoined);
            socket.off("message:new", handleNewMessage);
            socket.off("message:status", handleMessageStatus);
            socket.off("message:error", handleMessageError);

            if (socket.connected) {
                socket.emit("conversation:leave", { conversationId });
            }
        };
    }, [socket, conversationId, currentUserId, otherUserId, queryClient, refetch]);

    const handleSendMessage = (content: string) => {
        if (!socket.connected || sending) {
            setSendError("Connection unavailable. Please try again.");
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

        queryClient.setQueryData<MessagesCache>(
            ["messages", conversationId],
            (current) => {
                if (!current || current.pages.length === 0) return current;

                const pages = [...current.pages];
                pages[0] = { ...pages[0], data: [...pages[0].data, temporaryMessage] };

                return { ...current, pages };
            }
        );

        setSending(true);
        setSendError(null);
        socket.emit("message:send", { conversationId, content, clientMessageId });
    };

    const handleRetryMessage = (message: Message) => {
        if (!message.clientMessageId) {
            setSendError("Cannot retry this message.");
            return;
        }

        if (!socket.connected || sending) {
            setSendError("Connection unavailable. Please try again.");
            return;
        }

        queryClient.setQueryData<MessagesCache>(
            ["messages", conversationId],
            (current) => {
                if (!current) return current;

                return {
                    ...current,
                    pages: current.pages.map((page) => ({
                        ...page,
                        data: page.data.map((item) =>
                            item.clientMessageId === message.clientMessageId
                                ? { ...item, deliveryState: undefined }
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
        const yesterday = new Date(now);
        yesterday.setDate(now.getDate() - 1);

        const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

        if (date.toDateString() === now.toDateString()) {
            return `Last seen today at ${time}`;
        }

        if (date.toDateString() === yesterday.toDateString()) {
            return `Last seen yesterday at ${time}`;
        }

        return `Last seen ${date.toLocaleDateString([], {
            day: "numeric",
            month: "short",
            year: "numeric",
        })}`;
    };

    const getPresenceLabel = () => {
        if (userPresence.isOnline === true) return "Online";
        if (userPresence.isOnline === null) return "Checking status...";
        if (userPresence.lastSeen) return formatLastSeen(userPresence.lastSeen);
        return "Offline";
    };

    const messages =
        data?.pages
            .slice()
            .reverse()
            .flatMap((page) => page.data) ?? [];

    return (
        <section className="flex h-full min-h-0 flex-col bg-card">
            <header className="flex items-center gap-3 border-b px-4 py-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">
                    {otherUserName.charAt(0).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold tracking-tight">{otherUserName}</h2>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {userPresence.isOnline === true && (
                            <span className="size-2 rounded-full bg-green-500" />
                        )}
                        {getPresenceLabel()}
                    </p>
                </div>

                {(["AUDIO", "VIDEO"] as const).map((callType) => (
                    <button
                        key={callType}
                        type="button"
                        title={callType === "AUDIO" ? "Audio call" : "Video call"}
                        aria-label={callType === "AUDIO" ? "Start audio call" : "Start video call"}
                        disabled={!socket.connected}
                        onClick={() =>
                            initiateCall({ conversationId, receiverId: otherUserId, callType })
                        }
                        className="flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {callType === "AUDIO" ? (
                            <Phone className="size-4" />
                        ) : (
                            <Video className="size-4" />
                        )}
                    </button>
                ))}
            </header>

            {isError ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3">
                    <p className="text-sm text-destructive">Failed to load messages.</p>
                    <button onClick={() => refetch()} className="text-sm font-medium underline">
                        Try again
                    </button>
                </div>
            ) : (
                <>
                    {hasNextPage && (
                        <div className="pt-3 text-center">
                            <button
                                onClick={() => fetchNextPage()}
                                disabled={isFetchingNextPage}
                                className="rounded-full bg-muted px-4 py-1.5 text-xs font-medium disabled:opacity-50"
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
                <p role="alert" className="bg-destructive/10 px-4 py-2 text-xs text-destructive">
                    {sendError}
                </p>
            )}

            {sending && (
                <p role="status" className="flex items-center gap-2 px-4 py-1 text-xs text-muted-foreground">
                    <Loader2 className="size-3 animate-spin" />
                    Sending message...
                </p>
            )}

            <MessageInput
                onSend={handleSendMessage}
                disabled={sending || !socket.connected}
            />
        </section>
    );
}
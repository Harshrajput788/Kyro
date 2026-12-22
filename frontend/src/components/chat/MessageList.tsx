import { useEffect, useRef } from "react";
import { Check, CheckCheck, RotateCcw } from "lucide-react";

import type { Message } from "@/types/conversation.types";

interface MessageListProps {
    messages: Message[];
    currentUserId: number;
    isLoading?: boolean;
    onRetry?: (message: Message) => void;
}

export default function MessageList({
    messages,
    currentUserId,
    isLoading = false,
    onRetry,
}: MessageListProps) {
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages]);

    if (isLoading) {
        return (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
                {[1, 2, 3].map((item) => (
                    <div
                        key={item}
                        className="h-12 w-2/3 animate-pulse rounded-xl bg-muted"
                    />
                ))}
            </div>
        );
    }

    if (messages.length === 0) {
        return (
            <div className="flex flex-1 items-center justify-center p-6 text-center">
                <div>
                    <h3 className="font-semibold">No messages yet</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Send a message to start the conversation.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            {messages.map((message) => {
                const isOwnMessage =
                    message.senderId === currentUserId;

                const isFailed =
                    message.deliveryState === "FAILED";

                return (
                    <div
                        key={message.clientMessageId ?? message.id}
                        className={`flex ${
                            isOwnMessage
                                ? "justify-end"
                                : "justify-start"
                        }`}
                    >
                        <div
                            className={`max-w-[75%] rounded-2xl px-4 py-2 ${
                                isOwnMessage
                                    ? "rounded-br-sm bg-primary text-primary-foreground"
                                    : "rounded-bl-sm bg-muted"
                            }`}
                        >
                            <p className="break-words whitespace-pre-wrap text-sm">
                                {message.content ?? "Media message"}
                            </p>

                            <div
                                className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                                    isOwnMessage
                                        ? "text-primary-foreground/70"
                                        : "text-muted-foreground"
                                }`}
                            >
                                <span>
                                    {new Date(
                                        message.createdAt
                                    ).toLocaleTimeString("en-IN", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    })}
                                </span>

                                {isOwnMessage && !isFailed && (
                                    <>
                                        {message.status === "SENT" && (
                                            <Check
                                                size={13}
                                                aria-label="Sent"
                                            />
                                        )}

                                        {message.status === "DELIVERED" && (
                                            <CheckCheck
                                                size={13}
                                                aria-label="Delivered"
                                            />
                                        )}

                                        {message.status === "READ" && (
                                            <CheckCheck
                                                size={13}
                                                className="text-sky-400"
                                                aria-label="Read"
                                            />
                                        )}
                                    </>
                                )}
                            </div>

                            {isOwnMessage && isFailed && (
                                <div className="mt-2 flex items-center justify-between gap-4 border-t border-destructive/30 pt-2">
                                    <span className="text-xs text-destructive">
                                        Failed to send
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => onRetry?.(message)}
                                        disabled={!onRetry}
                                        className="flex items-center gap-1 text-xs font-semibold text-destructive hover:underline disabled:opacity-50"
                                    >
                                        <RotateCcw size={12} />
                                        Retry
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}

            <div ref={bottomRef} />
        </div>
    );
}
import { useEffect, useRef } from "react";
import { Check, CheckCheck, RotateCcw } from "lucide-react";

import type { Message } from "@/types/conversation.types";

interface MessageListProps {
    messages: Message[];
    currentUserId: number;
    isLoading?: boolean;
    onRetry?: (message: Message) => void;
}

const dayLabel = (date: Date) => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

export default function MessageList({
    messages,
    currentUserId,
    isLoading = false,
    onRetry,
}: MessageListProps) {
    const bottomRef = useRef<HTMLDivElement>(null);
    const last = messages[messages.length - 1];
    const lastKey = last?.clientMessageId ?? last?.id;

    // Scroll only when the newest message changes, not when older ones load
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, [lastKey]);

    if (isLoading) {
        return (
            <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
                {["w-1/2", "w-2/5 self-end", "w-3/5", "w-1/3 self-end"].map((size) => (
                    <div key={size} className={`h-11 animate-pulse rounded-2xl bg-muted ${size}`} />
                ))}
            </div>
        );
    }

    if (messages.length === 0) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <h3 className="text-lg font-semibold tracking-tight">No messages yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                    Send a message to start the conversation.
                </p>
            </div>
        );
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3">
            {messages.map((message, index) => {
                const previous = messages[index - 1];
                const sentAt = new Date(message.createdAt);
                const isOwn = message.senderId === currentUserId;
                const isFailed = message.deliveryState === "FAILED";
                const newDay =
                    !previous ||
                    new Date(previous.createdAt).toDateString() !== sentAt.toDateString();
                // Consecutive messages from one person sit closer together
                const grouped = !newDay && previous.senderId === message.senderId;

                return (
                    <div
                        key={message.clientMessageId ?? message.id}
                        className={`flex flex-col ${isOwn ? "items-end" : "items-start"} ${
                            grouped ? "mt-1" : "mt-4"
                        }`}
                    >
                        {newDay && (
                            <p className="mb-4 self-center rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                                {dayLabel(sentAt)}
                            </p>
                        )}

                        <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 md:max-w-[70%] ${
                                isOwn ? "bg-primary text-primary-foreground" : "bg-muted"
                            } ${isFailed ? "opacity-60" : ""}`}
                        >
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                                {message.content ?? "Media message"}
                            </p>

                            <div className="mt-0.5 flex items-center justify-end gap-1 text-[11px] opacity-70">
                                <time dateTime={sentAt.toISOString()}>
                                    {sentAt.toLocaleTimeString("en-IN", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    })}
                                </time>

                                {isOwn && !isFailed && message.status === "SENT" && (
                                    <Check size={13} aria-label="Sent" />
                                )}
                                {isOwn && !isFailed && message.status === "DELIVERED" && (
                                    <CheckCheck size={13} aria-label="Delivered" />
                                )}
                                {isOwn && !isFailed && message.status === "READ" && (
                                    <CheckCheck size={13} className="text-sky-400" aria-label="Read" />
                                )}
                            </div>
                        </div>

                        {isOwn && isFailed && (
                            <div className="mt-1 flex items-center gap-3 text-xs text-destructive">
                                <span>Failed to send</span>
                                <button
                                    type="button"
                                    onClick={() => onRetry?.(message)}
                                    disabled={!onRetry}
                                    className="flex items-center gap-1 font-semibold hover:underline disabled:opacity-50"
                                >
                                    <RotateCcw size={12} />
                                    Retry
                                </button>
                            </div>
                        )}
                    </div>
                );
            })}

            <div ref={bottomRef} />
        </div>
    );
}
import { useEffect, useRef, useState } from "react";
import {
    Bot,
    Send,
    Sparkles,
    UserRound,
    MessageSquare,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { useAIChat } from "@/hooks/mutations/useAIChat";
import type { ChatMessage } from "@/services/ai.service";

const suggestions = [
    "Explain a technical concept in simple terms.",
    "Give me 5 interesting blog topic ideas.",
    "Help me improve my blog introduction.",
    "Suggest creative titles for my next blog.",
];

function AnimatedText({ text }: { text: string }) {
    const tokens = text.split(/(\s+)/);

    return (
        <span>
            {tokens.map((token, index) => {
                if (/^\s+$/.test(token)) {
                    return token;
                }

                return (
                    <span
                        key={index}
                        className="word-reveal"
                        style={{
                            animationDelay: `${index * 30}ms`,
                        }}
                    >
                        {token}
                    </span>
                );
            })}
        </span>
    );
}

export default function AIChatPage() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");

    const bottomRef = useRef<HTMLDivElement>(null);

    const {
        mutateAsync,
        isPending,
        isError,
    } = useAIChat();

    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [messages, isPending]);

    const handleSend = async (text?: string) => {
        const content = (text ?? input).trim();

        if (!content || isPending) return;

        const updatedMessages: ChatMessage[] = [
            ...messages,
            {
                role: "user",
                content,
            },
        ];

        setMessages(updatedMessages);
        setInput("");

        try {
            const response = await mutateAsync(updatedMessages);

            setMessages([
                ...updatedMessages,
                {
                    role: "model",
                    content: response,
                },
            ]);
        } catch {
            // The mutation error is displayed below.
        }
    };

    const handleKeyDown = (
        event: React.KeyboardEvent<HTMLTextAreaElement>
    ) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            void handleSend();
        }
    };

    return (
        <main className="min-h-[calc(100vh-140px)] bg-background">
            <div className="mx-auto flex max-w-5xl flex-col px-4 py-8">

                <div className="mb-8 flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                        <Sparkles size={24} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold">
                            Kyro AI
                        </h1>

                        <p className="text-sm text-muted-foreground">
                            Your intelligent writing and learning assistant.
                        </p>
                    </div>
                </div>

                {/* Chat area */}
                <div className="flex min-h-137 flex-col rounded-2xl border bg-card">

                    <div className="flex items-center gap-2 border-b px-5 py-4">
                        <div className="h-2 w-2 rounded-full bg-green-500" />

                        <span className="text-sm font-medium">
                            AI Assistant
                        </span>

                        <span className="ml-auto text-xs text-muted-foreground">
                            Powered by Gemini
                        </span>
                    </div>

                    <div className="flex-1 space-y-6 overflow-y-auto p-5">

                        {/* Welcome screen */}
                        {messages.length === 0 && (
                            <div className="flex min-h-100 flex-col items-center justify-center text-center">

                                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                    <Bot size={34} />
                                </div>

                                <h2 className="text-2xl font-bold">
                                    How can I help you today?
                                </h2>

                                <p className="mt-2 max-w-md text-sm text-muted-foreground">
                                    Ask questions, explore ideas, understand
                                    technical concepts, or improve your blogs.
                                </p>

                                <div className="mt-8 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                                    {suggestions.map((suggestion) => (
                                        <button
                                            key={suggestion}
                                            onClick={() => void handleSend(suggestion)}
                                            className="rounded-xl border p-4 text-left text-sm transition hover:border-primary hover:bg-primary/5"
                                        >
                                            <MessageSquare
                                                size={18}
                                                className="mb-3 text-primary"
                                            />

                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Messages */}
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`flex gap-3 ${message.role === "user"
                                    ? "justify-end message-enter-user"
                                    : "justify-start message-enter-ai"
                                    }`}
                            >
                                {message.role === "model" && (
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                        <Bot size={20} />
                                    </div>
                                )}

                                <div
                                    className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-7 ${message.role === "user"
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted"
                                        }`}
                                >
                                    {message.role === "model" ? (
                                        <AnimatedText text={message.content} />
                                    ) : (
                                        message.content
                                    )}
                                </div>

                                {message.role === "user" && (
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted">
                                        <UserRound size={20} />
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Loading */}
                        {isPending && (
                            <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                    <Bot size={20} />
                                </div>

                                <div className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                                    Kyro is thinking...
                                </div>
                            </div>
                        )}

                        {/* Error */}
                        {isError && !isPending && (
                            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                                Something went wrong while generating
                                the response. Please try sending your
                                message again.
                            </div>
                        )}

                        <div ref={bottomRef} />
                    </div>

                    {/* Input */}
                    <div className="border-t p-4">
                        <div className="flex items-end gap-3 rounded-xl border bg-background p-2">

                            <Textarea
                                value={input}
                                onChange={(event) =>
                                    setInput(event.target.value)
                                }
                                onKeyDown={handleKeyDown}
                                placeholder="Message Kyro AI..."
                                rows={1}
                                className="max-h-36 min-h-10 resize-none border-0 shadow-none focus-visible:ring-0"
                            />

                            <Button
                                size="icon"
                                onClick={() => void handleSend()}
                                disabled={!input.trim() || isPending}
                                className="shrink-0"
                            >
                                <Send size={18} />
                            </Button>
                        </div>

                        <p className="mt-2 text-center text-xs text-muted-foreground">
                            Enter to send · Shift + Enter for a new line
                        </p>
                    </div>
                </div>
            </div>
        </main>
    );
}
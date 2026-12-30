import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowUp, RotateCcw, Sparkles, SquarePen } from "lucide-react";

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
    return (
        <>
            {text.split(/(\s+)/).map((token, index) =>
                /^\s+$/.test(token) ? (
                    token
                ) : (
                    <span
                        key={index}
                        className="word-reveal"
                        // Capped so long replies don't take a minute to appear
                        style={{ animationDelay: `${Math.min(index * 30, 1500)}ms` }}
                    >
                        {token}
                    </span>
                )
            )}
        </>
    );
}

export default function AIChatPage() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState("");
    const bottomRef = useRef<HTMLDivElement>(null);

    const { mutateAsync, isPending, isError } = useAIChat();
    const isEmpty = messages.length === 0;

    useEffect(() => {
        if (messages.length === 0) return;
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, [messages, isPending]);

    const requestReply = async (history: ChatMessage[]) => {
        try {
            const response = await mutateAsync(history);
            setMessages([...history, { role: "model", content: response }]);
        } catch {
            // The mutation error is displayed below.
        }
    };

    const handleSend = (text?: string) => {
        const content = (text ?? input).trim();
        if (!content || isPending) return;

        const history: ChatMessage[] = [...messages, { role: "user", content }];
        setMessages(history);
        setInput("");
        void requestReply(history);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            handleSend();
        }
    };

    return (
        <main className="mx-auto flex h-[calc(100dvh-80px)] min-h-125 max-w-3xl flex-col px-4">
            <header className="flex items-center justify-between gap-3 border-b py-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tighter">Kyro AI</h1>
                    <p className="text-xs text-muted-foreground">Powered by Gemini</p>
                </div>

                {!isEmpty && (
                    <Button
                        variant="outline"
                        className="rounded-full"
                        disabled={isPending}
                        onClick={() => setMessages([])}
                    >
                        <SquarePen className="size-4" />
                        New chat
                    </Button>
                )}
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto py-6">
                {isEmpty ? (
                    <div className="flex min-h-full flex-col justify-end">
                        <h2 className="max-w-lg text-balance text-4xl font-semibold leading-none tracking-tighter md:text-5xl">
                            What are you writing today?
                        </h2>
                        <p className="mt-3 text-muted-foreground">
                            Ask a question, explore an idea or improve a draft.
                        </p>

                        <div className="mt-8 divide-y border-y">
                            {suggestions.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => handleSend(suggestion)}
                                    className="block w-full px-1 py-3 text-left text-sm transition-colors hover:bg-muted"
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-6" aria-live="polite">
                        {messages.map((message, index) =>
                            message.role === "user" ? (
                                <div key={index} className="message-enter-user flex justify-end">
                                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-muted px-4 py-2.5 text-sm leading-6">
                                        {message.content}
                                    </p>
                                </div>
                            ) : (
                                <div key={index} className="message-enter-ai flex gap-3">
                                    <Sparkles className="mt-1.5 size-4 shrink-0" aria-label="Kyro AI" />
                                    <div className="min-w-0 whitespace-pre-wrap break-words leading-7">
                                        <AnimatedText text={message.content} />
                                    </div>
                                </div>
                            )
                        )}

                        {isPending && (
                            <p role="status" className="flex animate-pulse items-center gap-3 text-sm text-muted-foreground">
                                <Sparkles className="size-4" />
                                Kyro is thinking...
                            </p>
                        )}

                        {isError && !isPending && messages[messages.length - 1].role === "user" && (
                            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
                                Couldn’t generate a response.
                                <Button variant="outline" size="sm" onClick={() => void requestReply(messages)}>
                                    <RotateCcw className="size-3.5" />
                                    Try again
                                </Button>
                            </div>
                        )}

                        <div ref={bottomRef} />
                    </div>
                )}
            </div>

            <div className="pb-4">
                <div className="flex items-end gap-2 rounded-3xl border bg-background p-2 focus-within:border-foreground/50">
                    <Textarea
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Message Kyro AI..."
                        aria-label="Message Kyro AI"
                        rows={1}
                        className="max-h-36 min-h-10 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
                    />
                    <Button
                        size="icon"
                        aria-label="Send message"
                        onClick={() => handleSend()}
                        disabled={!input.trim() || isPending}
                        className="shrink-0 rounded-full"
                    >
                        <ArrowUp className="size-4" />
                    </Button>
                </div>
                <p className="mt-2 text-center text-xs text-muted-foreground">
                    Enter to send, Shift + Enter for a new line
                </p>
            </div>
        </main>
    );
}
import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type KeyboardEvent,
} from "react";
import { ArrowUp } from "lucide-react";

interface MessageInputProps {
    onSend: (content: string) => void;
    disabled?: boolean;
}

export default function MessageInput({ onSend, disabled = false }: MessageInputProps) {
    const [content, setContent] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const canSend = !disabled && content.trim().length > 0;

    // Grow with the text, up to the max height
    useEffect(() => {
        const element = textareaRef.current;
        if (!element) return;
        element.style.height = "auto";
        element.style.height = `${element.scrollHeight}px`;
    }, [content]);

    const send = () => {
        if (!canSend) return;
        onSend(content.trim());
        setContent("");
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        send();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        // Don't send while an input method is still composing a word
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            send();
        }
    };

    return (
        <form onSubmit={handleSubmit} className="p-3">
            <div className="flex items-end gap-2 rounded-3xl border bg-background p-1.5 focus-within:border-foreground/50">
                {/* Stays enabled while sending so it keeps focus */}
                <textarea
                    ref={textareaRef}
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Write a message..."
                    aria-label="Message"
                    rows={1}
                    maxLength={5000}
                    className="max-h-32 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-sm leading-5 outline-none"
                />

                <button
                    type="submit"
                    disabled={!canSend}
                    aria-label="Send message"
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
                >
                    <ArrowUp className="size-4" />
                </button>
            </div>
        </form>
    );
}
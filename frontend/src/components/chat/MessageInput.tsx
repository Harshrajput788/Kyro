import { useState, type FormEvent, type KeyboardEvent } from "react";
import { Send } from "lucide-react";

interface MessageInputProps {
    onSend: (content: string) => void;
    disabled?: boolean;
}

export default function MessageInput({
    onSend,
    disabled = false,
}: MessageInputProps) {
    const [content, setContent] = useState("");

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedContent = content.trim();

        if (!trimmedContent || disabled) return;

        onSend(trimmedContent);
        setContent("");
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();

            const trimmedContent = content.trim();

            if (!trimmedContent || disabled) return;

            onSend(trimmedContent);
            setContent("");
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="flex items-end gap-3 border-t bg-background p-3"
        >
            <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Write a message..."
                rows={1}
                maxLength={5000}
                disabled={disabled}
                className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-50"
            />

            <button
                type="submit"
                disabled={disabled || !content.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
                <Send size={18} />
            </button>
        </form>
    );
}
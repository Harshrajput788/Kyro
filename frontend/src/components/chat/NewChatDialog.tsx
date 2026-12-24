import { useEffect, useState } from "react";
import { MessageCircle, Search, Loader2, X } from "lucide-react";

import { useUserSearch } from "@/hooks/queries/useUserSearch";

import type { SearchUser } from "@/types/user.types";

interface NewChatDialogProps {
    open: boolean;
    onClose: () => void;
    onSelectUser: (user: SearchUser) => void;
}

export default function NewChatDialog({
    open,
    onClose,
    onSelectUser,
}: NewChatDialogProps) {
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 400);

        return () => clearTimeout(timer);
    }, [search]);

    const {
        data,
        isLoading,
        isFetching,
        isError,
    } = useUserSearch(debouncedSearch);

    useEffect(() => {
        if (!open) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setSearch("");
            setDebouncedSearch("");
        }
    }, [open]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="new-chat-title"
                className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-xl border bg-background shadow-xl"
            >
                <div className="flex items-center justify-between border-b p-4">
                    <div className="flex items-center gap-2">
                        <MessageCircle size={20} />

                        <h2
                            id="new-chat-title"
                            className="font-semibold"
                        >
                            New Chat
                        </h2>
                    </div>

                    <button
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="relative p-4">
                    <Search
                        size={18}
                        className="absolute left-7 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />

                    <input
                        autoFocus
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name or username..."
                        className="w-full rounded-lg border bg-background py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-ring"
                    />
                </div>

                <div className="min-h-50 flex-1 overflow-y-auto px-4 pb-4">
                    {search.trim().length < 2 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            Enter at least 2 characters to search.
                        </p>
                    ) : debouncedSearch !== search.trim() ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="animate-spin text-muted-foreground" />
                        </div>
                    ) : isLoading || isFetching ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="animate-spin text-muted-foreground" />
                        </div>
                    ) : isError ? (
                        <p className="py-8 text-center text-sm text-destructive">
                            Failed to search users. Please try again.
                        </p>
                    ) : !data?.data.length ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No users found.
                        </p>
                    ) : (
                        <div className="space-y-1">
                            {data.data.map((user) => (
                                <button
                                    key={user.id}
                                    onClick={() => onSelectUser(user)}
                                    className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-muted"
                                >
                                    {user.avatarUrl ? (
                                        <img
                                            src={user.avatarUrl}
                                            alt=""
                                            className="h-10 w-10 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted font-semibold">
                                            {user.name.charAt(0).toUpperCase()}
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">
                                            {user.name}
                                        </p>

                                        <p className="truncate text-xs text-muted-foreground">
                                            @{user.username}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
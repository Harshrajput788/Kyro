import { useEffect, useState } from "react";
import { Search, Loader2, X } from "lucide-react";

import { useUserSearch } from "@/hooks/queries/useUserSearch";

import type { SearchUser } from "@/types/user.types";

interface NewChatDialogProps {
    open: boolean;
    onClose: () => void;
    onSelectUser: (user: SearchUser) => void;
}

export default function NewChatDialog({ open, onClose, onSelectUser }: NewChatDialogProps) {
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
        return () => clearTimeout(timer);
    }, [search]);

    const { data, isLoading, isFetching, isError } = useUserSearch(debouncedSearch);

    useEffect(() => {
        if (!open) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setSearch("");
            setDebouncedSearch("");
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    if (!open) return null;

    const query = search.trim();
    const waiting = debouncedSearch !== query || isLoading || isFetching;
    const hint = "py-10 text-center text-sm text-muted-foreground";

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh]"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="New chat"
                className="flex max-h-[70vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border bg-background shadow-xl"
            >
                <div className="flex items-center gap-3 border-b px-4">
                    <Search className="size-5 shrink-0 text-muted-foreground" />
                    <input
                        autoFocus
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search by name or username"
                        aria-label="Search people"
                        className="w-full bg-transparent py-4 outline-none"
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="min-h-50 flex-1 overflow-y-auto p-2">
                    {query.length < 2 ? (
                        <p className={hint}>Enter at least 2 characters to search.</p>
                    ) : waiting ? (
                        <div className="flex justify-center py-10">
                            <Loader2 className="animate-spin text-muted-foreground" />
                        </div>
                    ) : isError ? (
                        <p className="py-10 text-center text-sm text-destructive">
                            Failed to search users. Please try again.
                        </p>
                    ) : !data?.data.length ? (
                        <p className={hint}>No users found.</p>
                    ) : (
                        data.data.map((user) => (
                            <button
                                key={user.id}
                                type="button"
                                onClick={() => onSelectUser(user)}
                                className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-muted"
                            >
                                {user.avatarUrl ? (
                                    <img src={user.avatarUrl} alt="" className="size-10 rounded-full object-cover" />
                                ) : (
                                    <div className="flex size-10 items-center justify-center rounded-full bg-muted font-semibold">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">{user.name}</p>
                                    <p className="truncate text-xs text-muted-foreground">@{user.username}</p>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
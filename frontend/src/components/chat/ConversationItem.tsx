import { useSocket } from "@/provider/SocketProvider";

import type { ConversationListItem } from "@/types/conversation.types";

interface ConversationItemProps {
    conversation: ConversationListItem;
    currentUserId: number;
    isSelected: boolean;
    onSelect: (conversationId: number) => void;
}

export default function ConversationItem({
    conversation,
    currentUserId,
    isSelected,
    onSelect,
}: ConversationItemProps) {
    const { getUserPresence } = useSocket();

    const otherMember = conversation.members.find(
        (member) => member.userId !== currentUserId
    );

    if (!otherMember) return null;

    const user = otherMember.user;
    const latest = conversation.messages?.[0];
    const isOnline = getUserPresence(otherMember.userId).isOnline === true;

    const sentAt = latest ? new Date(latest.createdAt) : null;
    const time =
        sentAt &&
        (sentAt.toDateString() === new Date().toDateString()
            ? sentAt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
            : sentAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }));

    return (
        <button
            type="button"
            onClick={() => onSelect(conversation.id)}
            aria-current={isSelected}
            className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors ${
                isSelected ? "bg-card shadow-sm" : "hover:bg-muted"
            }`}
        >
            <div className="relative size-11 shrink-0">
                {user.profile?.avatarUrl ? (
                    <img src={user.profile.avatarUrl} alt="" className="size-full rounded-full object-cover" />
                ) : (
                    <div className="flex size-full items-center justify-center rounded-full bg-muted font-semibold">
                        {user.name.charAt(0).toUpperCase()}
                    </div>
                )}
                {isOnline && (
                    <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-background bg-green-500">
                        <span className="sr-only">Online</span>
                    </span>
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-semibold">{user.name}</p>
                    {time && <span className="shrink-0 text-xs text-muted-foreground">{time}</span>}
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {latest ? latest.content || "Media message" : "Start a conversation"}
                </p>
            </div>
        </button>
    );
}
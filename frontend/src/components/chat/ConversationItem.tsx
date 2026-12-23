import { Circle } from "lucide-react";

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
    const latestMessage = conversation.messages?.[0];

    const presence = getUserPresence(otherMember.userId);

    const getLastSeen = () => {
        if (presence.isOnline === true) return "Online";

        if (presence.isOnline === null) {
            return "Checking status...";
        }

        if (!presence.lastSeen) return "Offline";

        const date = new Date(presence.lastSeen);
        const now = new Date();

        if (date.toDateString() === now.toDateString()) {
            return `Last seen ${date.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
            })}`;
        }

        return `Last seen ${date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
        })}`;
    };

    return (
        <button
            onClick={() => onSelect(conversation.id)}
            className={`flex w-full items-center gap-3 border-b p-4 text-left transition-colors hover:bg-muted/60 ${
                isSelected ? "bg-muted" : ""
            }`}
        >
            <div className="relative h-11 w-11 shrink-0">
                <div className="h-full w-full overflow-hidden rounded-full bg-muted">
                    {user.profile?.avatarUrl ? (
                        <img
                            src={user.profile.avatarUrl}
                            alt={user.name}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center font-semibold">
                            {user.name.charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                {presence.isOnline === true && (
                    <Circle
                        size={12}
                        className="absolute bottom-0 right-0 fill-green-500 text-background"
                        strokeWidth={3}
                    />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold">
                        {user.name}
                    </h3>

                    {latestMessage && (
                        <span className="shrink-0 text-xs text-muted-foreground">
                            {new Date(
                                latestMessage.createdAt
                            ).toLocaleDateString("en-IN")}
                        </span>
                    )}
                </div>

                <p className="truncate text-xs text-muted-foreground">
                    @{user.username}
                </p>

                <p
                    className={`mt-1 truncate text-xs ${
                        presence.isOnline === true
                            ? "text-green-500"
                            : "text-muted-foreground"
                    }`}
                >
                    {getLastSeen()}
                </p>

                <p className="mt-1 truncate text-sm text-muted-foreground">
                    {latestMessage
                        ? latestMessage.content || "Media message"
                        : "Start a conversation"}
                </p>
            </div>
        </button>
    );
}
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
    const otherMember = conversation.members.find(
        (member) => member.userId !== currentUserId
    );

    if (!otherMember) return null;

    const user = otherMember.user;
    const latestMessage = conversation.messages?.[0];

    return (
        <button
            onClick={() => onSelect(conversation.id)}
            className={`flex w-full items-center gap-3 border-b p-4 text-left transition-colors hover:bg-muted/60 ${
                isSelected ? "bg-muted" : ""
            }`}
        >
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-muted">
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

                <p className="mt-1 truncate text-sm text-muted-foreground">
                    {latestMessage
                        ? latestMessage.content || "Media message"
                        : "Start a conversation"}
                </p>
            </div>
        </button>
    );
}
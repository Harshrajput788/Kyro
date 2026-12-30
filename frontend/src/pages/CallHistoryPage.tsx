import { useState } from "react";
import {
    Phone,
    Video,
    PhoneIncoming,
    PhoneOutgoing,
    PhoneMissed,
    PhoneCall,
    Clock,
    RefreshCw,
} from "lucide-react";

import { useAppSelector } from "@/store/hook";
import { useCallHistory } from "@/hooks/queries/useCallHistory";
import { useInitiateCall } from "@/hooks/mutations/useInitiateCall";
import { conversationService } from "@/services/conversation.service";

import type {
    CallHistoryItem,
    CallStatus,
} from "@/services/call.service";

import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const getInitials = (name: string) =>
    name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes === 0) return `${remainingSeconds}s`;

    return `${minutes}m ${remainingSeconds}s`;
};

const formatDate = (date: string) =>
    new Date(date).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

const getStatusVariant = (status: CallStatus) => {
    switch (status) {
        case "COMPLETED":
            return "default";

        case "MISSED":
        case "FAILED":
            return "destructive";

        case "REJECTED":
        case "CANCELLED":
            return "secondary";

        default:
            return "outline";
    }
};

function CallItem({
    call,
    currentUserId,
}: {
    call: CallHistoryItem;
    currentUserId: number;
}) {
    const isOutgoing = call.callerId === currentUserId;
    const otherUser = isOutgoing ? call.receiver : call.caller;

    const [isCalling, setIsCalling] = useState(false);
    const [callbackError, setCallbackError] = useState<string | null>(null);

    const { initiateCall } = useInitiateCall();

    const isMissed =
        call.status === "MISSED" ||
        call.status === "REJECTED" ||
        call.status === "FAILED";

    const CallIcon = call.type === "VIDEO" ? Video : Phone;

    const DirectionIcon = isMissed
        ? PhoneMissed
        : isOutgoing
            ? PhoneOutgoing
            : PhoneIncoming;

    const handleCallback = async () => {
        if (isCalling) return;

        setIsCalling(true);
        setCallbackError(null);

        try {
            let conversationId: number | null = null;

            let page = 1;
            let totalPages = 1;

            // Search all conversation pages to find the existing conversation.
            while (page <= totalPages) {
                const response = await conversationService.getConversations(
                    page,
                    20
                );

                totalPages = response.pagination.totalPages;

                const conversation = response.data.find((item) => {
                    const memberIds = item.members.map(
                        (member) => member.userId
                    );

                    return (
                        memberIds.includes(currentUserId) &&
                        memberIds.includes(otherUser.id)
                    );
                });

                if (conversation) {
                    conversationId = conversation.id;
                    break;
                }

                page++;
            }

            if (!conversationId) {
                throw new Error(
                    "No existing conversation found with this user."
                );
            }

            initiateCall({
                conversationId,
                receiverId: otherUser.id,
                callType: call.type,
            });
        } catch (error) {
            setCallbackError(
                error instanceof Error
                    ? error.message
                    : "Unable to initiate callback."
            );
        } finally {
            setIsCalling(false);
        }
    };

    return (
        <div className="rounded-xl border bg-card p-4 transition-colors hover:bg-accent/30">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="h-11 w-11">
                        <AvatarImage
                            src={otherUser.profile?.avatarUrl ?? undefined}
                            alt={otherUser.name}
                        />
                        <AvatarFallback>
                            {getInitials(otherUser.name)}
                        </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0">
                        <h3 className="truncate font-semibold">
                            {otherUser.name}
                        </h3>

                        <p className="text-sm text-muted-foreground">
                            @{otherUser.username}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                                <DirectionIcon size={14} />
                                {isOutgoing ? "Outgoing" : "Incoming"}
                            </span>

                            <span>•</span>

                            <span className="flex items-center gap-1">
                                <CallIcon size={14} />
                                {call.type === "VIDEO"
                                    ? "Video call"
                                    : "Audio call"}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <div className="text-sm text-muted-foreground">
                        <p>{formatDate(call.createdAt)}</p>

                        <p className="mt-1 flex items-center gap-1">
                            <Clock size={13} />
                            {formatDuration(call.duration)}
                        </p>
                    </div>

                    <Badge variant={getStatusVariant(call.status)}>
                        {call.status.toLowerCase()}
                    </Badge>

                    <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCallback}
                        disabled={isCalling}
                    >
                        {isCalling ? (
                            <RefreshCw
                                size={15}
                                className="mr-2 animate-spin"
                            />
                        ) : (
                            <PhoneCall size={15} className="mr-2" />
                        )}
                        {isCalling ? "Connecting..." : "Call back"}
                    </Button>
                </div>
            </div>

            {callbackError && (
                <p className="mt-3 text-sm text-destructive">
                    {callbackError}
                </p>
            )}
        </div>
    );
}

function CallSkeleton() {
    return (
        <div className="flex items-center gap-4 rounded-xl border p-4">
            <Skeleton className="h-11 w-11 rounded-full" />

            <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
            </div>

            <Skeleton className="h-6 w-20" />
        </div>
    );
}

export default function CallHistoryPage() {
    const user = useAppSelector((state) => state.auth.user);

    const [page, setPage] = useState(1);

    const { data, isLoading, isError, refetch, isFetching } =
        useCallHistory(page, 20);

    if (!user) return null;

    return (
        <div className="mx-auto max-w-5xl px-4 py-8">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold">
                        Call History
                    </h1>

                    <p className="mt-1 text-sm text-muted-foreground">
                        View your previous audio and video calls.
                    </p>
                </div>

                <Button
                    variant="outline"
                    onClick={() => refetch()}
                    disabled={isFetching}
                >
                    <RefreshCw
                        size={16}
                        className={`mr-2 ${
                            isFetching ? "animate-spin" : ""
                        }`}
                    />
                    Refresh
                </Button>
            </div>

            <div className="space-y-3">
                {isLoading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                        <CallSkeleton key={index} />
                    ))
                ) : isError ? (
                    <div className="rounded-xl border p-8 text-center">
                        <p className="text-sm text-destructive">
                            Failed to load call history.
                        </p>

                        <Button
                            className="mt-4"
                            variant="outline"
                            onClick={() => refetch()}
                        >
                            Try again
                        </Button>
                    </div>
                ) : data?.calls.length ? (
                    data.calls.map((call) => (
                        <CallItem
                            key={call.id}
                            call={call}
                            currentUserId={user.id}
                        />
                    ))
                ) : (
                    <div className="rounded-xl border p-12 text-center">
                        <Phone
                            size={42}
                            className="mx-auto mb-4 text-muted-foreground"
                        />

                        <h2 className="font-semibold">
                            No calls yet
                        </h2>

                        <p className="mt-2 text-sm text-muted-foreground">
                            Your audio and video call history will appear here.
                        </p>
                    </div>
                )}
            </div>

            {data && data.pagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                        Page {data.pagination.page} of{" "}
                        {data.pagination.totalPages}
                    </p>

                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1 || isFetching}
                            onClick={() => setPage((prev) => prev - 1)}
                        >
                            Previous
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={
                                page >= data.pagination.totalPages ||
                                isFetching
                            }
                            onClick={() => setPage((prev) => prev + 1)}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
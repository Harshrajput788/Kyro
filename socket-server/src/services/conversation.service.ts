import { env } from "../config/env.js";

interface MembershipResponse {
    success: boolean;
    authorized: boolean;
}

interface CreateMessageResponse {
    success: boolean;
    message: string;
    data: {
        id: number;
        conversationId: number;
        senderId: number;
        clientMessageId: string;
        content: string;
        type: string;
        status: string;
        createdAt: string;
    };
}

export const verifyConversationMembership = async (
    userId: string,
    conversationId: number
): Promise<boolean> => {
    try {
        const url = new URL(
            "/api/conversation/internal/verify-membership",
            env.BACKEND_URL
        );

        url.searchParams.set("conversationId", String(conversationId));
        url.searchParams.set("userId", userId);

        const response = await fetch(url, {
            method: "GET",
            headers: {
                "x-socket-secret": env.SOCKET_INTERNAL_SECRET,
            },
            signal: AbortSignal.timeout(5000),
        });

        if (!response.ok) {
            return false;
        }

        const data = await response.json() as MembershipResponse;

        return data.success === true && data.authorized === true;
    } catch (error) {
        console.error(
            "Conversation membership verification failed:",
            error
        );

        return false;
    }
};

export const saveMessage = async (
    conversationId: number,
    senderId: string,
    content: string,
    clientMessageId: string
) => {
    const url = new URL(
        "/api/conversation/internal/message",
        env.BACKEND_URL
    );

    const response = await fetch(url, {
        method: "POST",
        headers: {
            Origin: env.FRONTEND_URL,
            "Content-Type": "application/json",
            "x-socket-secret": env.SOCKET_INTERNAL_SECRET,
        },
        body: JSON.stringify({
            conversationId,
            senderId: Number(senderId),
            content,
            clientMessageId,
        }),
        signal: AbortSignal.timeout(10000),
    });

    const result =
        await response.json() as CreateMessageResponse;

    if (!response.ok || !result.success) {
        throw new Error(
            result.message || "Failed to save message"
        );
    }

    return result.data;
};

interface UpdateMessageStatusResponse {
    success: boolean;
    message: string;
    data: {
        updatedCount: number;
    };
}

export const updateMessageStatus = async (
    conversationId: number,
    userId: string,
    status: "DELIVERED" | "READ"
) => {
    const url = new URL(
        "/api/conversation/internal/message-status",
        env.BACKEND_URL
    );

    const response = await fetch(url, {
        method: "POST",
        headers: {
            Origin: env.FRONTEND_URL,
            "Content-Type": "application/json",
            "x-socket-secret": env.SOCKET_INTERNAL_SECRET,
        },
        body: JSON.stringify({
            conversationId,
            userId: Number(userId),
            status,
        }),
        signal: AbortSignal.timeout(10000),
    });

    const result =
        await response.json() as UpdateMessageStatusResponse;

    if (!response.ok || !result.success) {
        throw new Error(
            result.message || "Failed to update message status"
        );
    }

    return result.data;
};

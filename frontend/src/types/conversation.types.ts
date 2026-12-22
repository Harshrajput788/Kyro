import type { Profile } from "./profile.types";

export type MessageType = "TEXT" | "IMAGE" | "VIDEO" | "FILE";

export type MessageStatus = "SENT" | "DELIVERED" | "READ";

export interface ConversationUser {
    id: number;
    name: string;
    username: string;
    profile: Profile | null;
}

export interface ConversationMember {
    userId: number;
    joinedAt?: string;
    user: ConversationUser;
}

export interface Message {
    id: number;
    conversationId: number;
    senderId: number;
    content: string | null;
    clientMessageId?: string;
    mediaUrl?: string | null;
    type: MessageType;
    status: MessageStatus;
    deliveryState?: "FAILED";
    createdAt: string;
}

export interface Conversation {
    id: number;
    createdAt: string;
    updatedAt: string;
    members: ConversationMember[];
}

export interface ConversationListItem extends Conversation {
    messages: Message[];
}

export interface CreateConversationPayload {
    userId: number;
}

export interface ConversationPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface ConversationsResponse {
    success: boolean;
    message: string;
    data: ConversationListItem[];
    pagination: ConversationPagination;
}

export interface ConversationResponse {
    success: boolean;
    message: string;
    data: Conversation;
}

export interface SendMessagePayload {
    conversationId: number;
    content: string;
}

export interface MessagePagination {
    page: number;
    limit: number;
    hasNextPage: boolean;
    nextPage: number | null;
}

export interface MessagesResponse {
    success: boolean;
    message: string;
    data: Message[];
    pagination: MessagePagination;
}
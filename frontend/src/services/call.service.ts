import { api } from "@/config/axios";

export type CallType = "AUDIO" | "VIDEO";

export type CallStatus =
    | "RINGING"
    | "ONGOING"
    | "COMPLETED"
    | "REJECTED"
    | "MISSED"
    | "FAILED"
    | "CANCELLED";

export interface CallHistoryUser {
    id: number;
    name: string;
    username: string;
    profile: {
        avatarUrl: string | null;
    } | null;
}

export interface CallHistoryItem {
    id: number;
    socketCallId: string;
    callerId: number;
    receiverId: number;
    type: CallType;
    status: CallStatus;
    startedAt: string;
    endedAt: string | null;
    duration: number;
    createdAt: string;
    caller: CallHistoryUser;
    receiver: CallHistoryUser;
}

export interface CallHistoryResponse {
    calls: CallHistoryItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

interface ApiResponse {
    success: boolean;
    message: string;
    data: CallHistoryItem[];
    pagination: CallHistoryResponse["pagination"];
}

export const getCallHistory = async (
    page = 1,
    limit = 20,
    signal?: AbortSignal
): Promise<CallHistoryResponse> => {
    const response = await api.get<ApiResponse>(
        "/call/history",
        {
            params: { page, limit },
            signal,
        }
    );

    return {
        calls: response.data.data,
        pagination: response.data.pagination,
    };
};
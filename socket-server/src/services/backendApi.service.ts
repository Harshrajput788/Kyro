import { env } from "../config/env.js";

interface BackendResponse<T = unknown> {
    success: boolean;
    message?: string;
    data?: T;
}

type CallType = "AUDIO" | "VIDEO";

type CallStatus =
    | "ONGOING"
    | "COMPLETED"
    | "REJECTED"
    | "MISSED"
    | "FAILED"
    | "CANCELLED";

const BACKEND_URL = env.BACKEND_URL.replace(/\/+$/, "")
    .replace(/\/api$/i, "");

const BASE_URL = `${BACKEND_URL}/api`;

async function backendRequest<T = unknown>(
    path: string,
    method: "GET" | "POST" | "PATCH",
    body?: unknown
): Promise<BackendResponse<T>> {
    let response: Response;

    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers: {
                "Content-Type": "application/json",
                "x-socket-secret": env.SOCKET_INTERNAL_SECRET,
            },
            ...(body !== undefined
                ? { body: JSON.stringify(body) }
                : {}),
            signal: AbortSignal.timeout(10000),
        });
    } catch (error) {
        if (error instanceof Error) {
            throw new Error(
                `Backend connection failed: ${error.message}`
            );
        }

        throw new Error("Unable to connect to backend server");
    }

    let result: BackendResponse<T>;

    try {
        result = await response.json() as BackendResponse<T>;
    } catch {
        throw new Error(
            `Backend returned an invalid response. HTTP ${response.status}`
        );
    }

    if (!response.ok || !result.success) {
        throw new Error(
            result.message ??
            `Backend request failed with status ${response.status}`
        );
    }

    return result;
}

export const backendApi = {
    initiateCall(data: {
        socketCallId: string;
        callerId: number;
        receiverId: number;
        type: CallType;
    }) {
        return backendRequest(
            "/call/internal/initiate",
            "POST",
            data
        );
    },

    updateCallStatus(
        socketCallId: string,
        status: CallStatus
    ) {
        return backendRequest(
            `/call/internal/${encodeURIComponent(socketCallId)}/status`,
            "PATCH",
            { status }
        );
    },
};
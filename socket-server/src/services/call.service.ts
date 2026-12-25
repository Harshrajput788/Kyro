import { randomUUID } from "node:crypto";
import type { CallType } from "../types/call.types.js";

export interface ActiveCall {
    callId: string;
    conversationId: number;
    callerId: number;
    receiverId: number;
    callType: CallType;
    status: "RINGING" | "ACCEPTED";
    createdAt: number;
}

const activeCalls = new Map<string, ActiveCall>();

export const callService = {
    createCall(data: {
        conversationId: number;
        callerId: number;
        receiverId: number;
        callType: CallType;
    }): ActiveCall | null {
        // Prevent either participant from joining another active call.
        const hasActiveCall = Array.from(activeCalls.values()).some(
            (call) =>
                call.callerId === data.callerId ||
                call.receiverId === data.callerId ||
                call.callerId === data.receiverId ||
                call.receiverId === data.receiverId
        );

        if (hasActiveCall) {
            return null;
        }

        const call: ActiveCall = {
            callId: randomUUID(),
            ...data,
            status: "RINGING",
            createdAt: Date.now(),
        };

        activeCalls.set(call.callId, call);

        return call;
    },

    getCall(callId: string): ActiveCall | null {
        return activeCalls.get(callId) ?? null;
    },

    getCallsForUser(userId: number): ActiveCall[] {
        return Array.from(activeCalls.values()).filter(
            (call) =>
                call.callerId === userId ||
                call.receiverId === userId
        );
    },

    acceptCall(
        callId: string,
        userId: number
    ): ActiveCall | null {
        const call = activeCalls.get(callId);

        if (
            !call ||
            call.receiverId !== userId ||
            call.status !== "RINGING"
        ) {
            return null;
        }

        call.status = "ACCEPTED";

        return call;
    },

    endCall(
        callId: string,
        userId: number
    ): ActiveCall | null {
        const call = activeCalls.get(callId);

        if (
            !call ||
            (call.callerId !== userId &&
                call.receiverId !== userId)
        ) {
            return null;
        }

        activeCalls.delete(callId);

        return call;
    },
};
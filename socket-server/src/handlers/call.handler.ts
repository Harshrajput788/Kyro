import type { Server, Socket } from "socket.io";

import { verifyConversationMembership } from "../services/conversation.service.js";
import { callService } from "../services/call.service.js";
import { backendApi } from "../services/backendApi.service.js";

import type {
    CallInitiatePayload,
    IncomingCallPayload,
} from "../types/call.types.js";

const CALL_TIMEOUT_MS = 30_000;

const callTimers = new Map<
    string,
    ReturnType<typeof setTimeout>
>();

type FinalCallStatus =
    | "COMPLETED"
    | "REJECTED"
    | "MISSED"
    | "FAILED"
    | "CANCELLED";

const clearCallTimer = (callId: string) => {
    const timer = callTimers.get(callId);

    if (timer) {
        clearTimeout(timer);
        callTimers.delete(callId);
    }
};

const emitCallError = (
    socket: Socket,
    message: string,
    code?: string
) => {
    socket.emit("call:error", {
        message,
        ...(code ? { code } : {}),
    });
};

const logCallError = (
    action: string,
    error: unknown
) => {
    console.error(
        `[CALL] ${action}:`,
        error instanceof Error
            ? error.message
            : error
    );
};

export const registerCallHandlers = (
    io: Server,
    socket: Socket,
    userId: string
) => {
    const currentUserId = Number(userId);

    // Initiate a call
    socket.on(
        "call:initiate",
        async (data: CallInitiatePayload) => {
            let createdCallId: string | null = null;

            try {
                const {
                    conversationId,
                    receiverId,
                    callType,
                } = data ?? {};

                const callerId = currentUserId;

                if (
                    !Number.isSafeInteger(callerId) ||
                    callerId <= 0 ||
                    !Number.isSafeInteger(conversationId) ||
                    conversationId <= 0 ||
                    !Number.isSafeInteger(receiverId) ||
                    receiverId <= 0 ||
                    receiverId === callerId ||
                    !["AUDIO", "VIDEO"].includes(callType)
                ) {
                    emitCallError(
                        socket,
                        "Invalid call details"
                    );
                    return;
                }

                // Verify both users belong to the conversation.
                const [callerIsMember, receiverIsMember] =
                    await Promise.all([
                        verifyConversationMembership(
                            userId,
                            conversationId
                        ),
                        verifyConversationMembership(
                            String(receiverId),
                            conversationId
                        ),
                    ]);

                if (!callerIsMember || !receiverIsMember) {
                    emitCallError(
                        socket,
                        "Unauthorized call request"
                    );
                    return;
                }

                // Create the in-memory call.
                const call = callService.createCall({
                    conversationId,
                    callerId,
                    receiverId,
                    callType,
                });

                if (!call) {
                    emitCallError(
                        socket,
                        "You or the other user is already in an active call.",
                        "CALL_BUSY"
                    );
                    return;
                }

                createdCallId = call.callId;

                // Persist the call before notifying users.
                await backendApi.initiateCall({
                    socketCallId: call.callId,
                    callerId: call.callerId,
                    receiverId: call.receiverId,
                    type: call.callType,
                });

                // Start unanswered-call timeout.
                const timer = setTimeout(async () => {
                    try {
                        const activeCall = callService.getCall(
                            call.callId
                        );

                        if (
                            !activeCall ||
                            activeCall.status !== "RINGING"
                        ) {
                            callTimers.delete(call.callId);
                            return;
                        }

                        // Remove the call from active memory.
                        const expiredCall = callService.endCall(
                            call.callId,
                            activeCall.callerId
                        );

                        callTimers.delete(call.callId);

                        if (!expiredCall) return;

                        // Persist missed status.
                        try {
                            await backendApi.updateCallStatus(
                                expiredCall.callId,
                                "MISSED"
                            );
                        } catch (error) {
                            logCallError(
                                `Failed to persist missed call ${expiredCall.callId}`,
                                error
                            );
                        }

                        const payload = {
                            callId: expiredCall.callId,
                            callerId: expiredCall.callerId,
                            receiverId: expiredCall.receiverId,
                        };

                        io.to(`user:${expiredCall.callerId}`).emit(
                            "call:timeout",
                            payload
                        );

                        io.to(`user:${expiredCall.receiverId}`).emit(
                            "call:timeout",
                            payload
                        );

                        console.log(
                            `[CALL] Call ${expiredCall.callId} timed out`
                        );
                    } catch (error) {
                        logCallError("Timeout error", error);
                    }
                }, CALL_TIMEOUT_MS);

                callTimers.set(call.callId, timer);

                const incomingCall: IncomingCallPayload = {
                    callId: call.callId,
                    conversationId: call.conversationId,
                    callerId: call.callerId,
                    callType: call.callType,
                };

                // Notify receiver.
                io.to(`user:${receiverId}`).emit(
                    "call:incoming",
                    incomingCall
                );

                // Notify caller.
                socket.emit("call:outgoing", {
                    callId: call.callId,
                    receiverId,
                    callType,
                    status: call.status,
                });

                console.log(
                    `[CALL] User ${callerId} initiated ${callType} call to ${receiverId}`
                );
            } catch (error) {
                logCallError("Initiation error", error);

                if (createdCallId) {
                    const call = callService.getCall(
                        createdCallId
                    );

                    if (call) {
                        callService.endCall(
                            createdCallId,
                            call.callerId
                        );
                    }

                    clearCallTimer(createdCallId);

                    // Best-effort cleanup in PostgreSQL.
                    try {
                        await backendApi.updateCallStatus(
                            createdCallId,
                            "FAILED"
                        );
                    } catch (persistenceError) {
                        logCallError(
                            `Failed to clean up call ${createdCallId}`,
                            persistenceError
                        );
                    }
                }

                emitCallError(
                    socket,
                    "Unable to initiate call. Please try again.",
                    "CALL_INITIATION_FAILED"
                );
            }
        }
    );

    // Accept a call
    socket.on(
        "call:accept",
        async (data: { callId: string }) => {
            try {
                if (
                    typeof data?.callId !== "string" ||
                    !data.callId.trim()
                ) {
                    emitCallError(socket, "Invalid call ID");
                    return;
                }

                const call = callService.acceptCall(
                    data.callId,
                    currentUserId
                );

                if (!call) {
                    emitCallError(
                        socket,
                        "Call not found or cannot be accepted"
                    );
                    return;
                }

                // Persist acceptance.
                try {
                    await backendApi.updateCallStatus(
                        call.callId,
                        "ONGOING"
                    );
                } catch (error) {
                    logCallError(
                        "Failed to persist call acceptance",
                        error
                    );

                    callService.endCall(
                        call.callId,
                        currentUserId
                    );

                    clearCallTimer(call.callId);

                    try {
                        await backendApi.updateCallStatus(
                            call.callId,
                            "FAILED"
                        );
                    } catch (persistenceError) {
                        logCallError(
                            "Failed to mark call as failed",
                            persistenceError
                        );
                    }

                    emitCallError(
                        socket,
                        "Unable to accept call. Please try again."
                    );

                    return;
                }

                clearCallTimer(call.callId);

                // Notify caller.
                io.to(`user:${call.callerId}`).emit(
                    "call:accepted",
                    {
                        callId: call.callId,
                        receiverId: call.receiverId,
                    }
                );

                socket.emit("call:accepted:success", {
                    callId: call.callId,
                });

                console.log(
                    `[CALL] User ${currentUserId} accepted call ${call.callId}`
                );
            } catch (error) {
                logCallError("Accept error", error);

                emitCallError(
                    socket,
                    "Unable to accept call"
                );
            }
        }
    );

    // Reject a call
    socket.on(
        "call:reject",
        async (data: { callId: string }) => {
            try {
                if (
                    typeof data?.callId !== "string" ||
                    !data.callId.trim()
                ) {
                    emitCallError(socket, "Invalid call ID");
                    return;
                }

                const existingCall = callService.getCall(
                    data.callId
                );

                if (
                    !existingCall ||
                    existingCall.receiverId !== currentUserId ||
                    existingCall.status !== "RINGING"
                ) {
                    emitCallError(
                        socket,
                        "Call not found or cannot be rejected"
                    );
                    return;
                }

                // Persist rejection.
                await backendApi.updateCallStatus(
                    existingCall.callId,
                    "REJECTED"
                );

                const call = callService.endCall(
                    data.callId,
                    currentUserId
                );

                if (!call) {
                    emitCallError(
                        socket,
                        "Unable to reject call"
                    );
                    return;
                }

                clearCallTimer(call.callId);

                io.to(`user:${call.callerId}`).emit(
                    "call:rejected",
                    {
                        callId: call.callId,
                        receiverId: call.receiverId,
                    }
                );

                socket.emit("call:rejected:success", {
                    callId: call.callId,
                });

                console.log(
                    `[CALL] User ${currentUserId} rejected call ${call.callId}`
                );
            } catch (error) {
                logCallError("Reject error", error);

                emitCallError(
                    socket,
                    "Unable to reject call"
                );
            }
        }
    );

    // Send WebRTC offer
    socket.on(
        "call:offer",
        (data: {
            callId: string;
            offer: RTCSessionDescriptionInit;
        }) => {
            try {
                const call = callService.getCall(
                    data?.callId
                );

                if (
                    !call ||
                    call.callerId !== currentUserId ||
                    call.status !== "ACCEPTED" ||
                    !data.offer ||
                    data.offer.type !== "offer" ||
                    typeof data.offer.sdp !== "string"
                ) {
                    emitCallError(
                        socket,
                        "Invalid call offer"
                    );
                    return;
                }

                io.to(`user:${call.receiverId}`).emit(
                    "call:offer",
                    {
                        callId: call.callId,
                        offer: data.offer,
                    }
                );
            } catch (error) {
                logCallError("Offer error", error);

                emitCallError(
                    socket,
                    "Unable to send call offer"
                );
            }
        }
    );

    // Send WebRTC answer
    socket.on(
        "call:answer",
        (data: {
            callId: string;
            answer: RTCSessionDescriptionInit;
        }) => {
            try {
                const call = callService.getCall(
                    data?.callId
                );

                if (
                    !call ||
                    call.receiverId !== currentUserId ||
                    call.status !== "ACCEPTED" ||
                    !data.answer ||
                    data.answer.type !== "answer" ||
                    typeof data.answer.sdp !== "string"
                ) {
                    emitCallError(
                        socket,
                        "Invalid call answer"
                    );
                    return;
                }

                io.to(`user:${call.callerId}`).emit(
                    "call:answer",
                    {
                        callId: call.callId,
                        answer: data.answer,
                    }
                );
            } catch (error) {
                logCallError("Answer error", error);

                emitCallError(
                    socket,
                    "Unable to send call answer"
                );
            }
        }
    );

    // Exchange ICE candidates
    socket.on(
        "call:ice-candidate",
        (data: {
            callId: string;
            candidate: RTCIceCandidateInit;
        }) => {
            try {
                const call = callService.getCall(
                    data?.callId
                );

                if (
                    !call ||
                    call.status !== "ACCEPTED" ||
                    (
                        call.callerId !== currentUserId &&
                        call.receiverId !== currentUserId
                    ) ||
                    !data.candidate ||
                    typeof data.candidate.candidate !== "string"
                ) {
                    emitCallError(
                        socket,
                        "Invalid ICE candidate"
                    );
                    return;
                }

                const receiverId =
                    call.callerId === currentUserId
                        ? call.receiverId
                        : call.callerId;

                io.to(`user:${receiverId}`).emit(
                    "call:ice-candidate",
                    {
                        callId: call.callId,
                        candidate: data.candidate,
                    }
                );
            } catch (error) {
                logCallError(
                    "ICE candidate error",
                    error
                );

                emitCallError(
                    socket,
                    "Unable to exchange ICE candidate"
                );
            }
        }
    );

    // End a call manually or after media failure
    socket.on(
        "call:end",
        async (data: { callId: string }) => {
            try {
                if (
                    typeof data?.callId !== "string" ||
                    !data.callId.trim()
                ) {
                    emitCallError(socket, "Invalid call ID");
                    return;
                }

                const existingCall = callService.getCall(
                    data.callId
                );

                if (
                    !existingCall ||
                    (
                        existingCall.callerId !== currentUserId &&
                        existingCall.receiverId !== currentUserId
                    )
                ) {
                    emitCallError(
                        socket,
                        "Call not found or unauthorized"
                    );
                    return;
                }

                const finalStatus: FinalCallStatus =
                    existingCall.status === "ACCEPTED"
                        ? "COMPLETED"
                        : "CANCELLED";

                // Persist before removing active call.
                await backendApi.updateCallStatus(
                    existingCall.callId,
                    finalStatus
                );

                const call = callService.endCall(
                    data.callId,
                    currentUserId
                );

                if (!call) {
                    emitCallError(
                        socket,
                        "Unable to end call"
                    );
                    return;
                }

                clearCallTimer(call.callId);

                const otherUserId =
                    call.callerId === currentUserId
                        ? call.receiverId
                        : call.callerId;

                io.to(`user:${otherUserId}`).emit(
                    "call:ended",
                    {
                        callId: call.callId,
                        endedBy: currentUserId,
                        reason: "ENDED",
                    }
                );

                socket.emit("call:ended:success", {
                    callId: call.callId,
                });

                console.log(
                    `[CALL] User ${currentUserId} ended call ${call.callId} (${finalStatus})`
                );
            } catch (error) {
                logCallError("End error", error);

                emitCallError(
                    socket,
                    "Unable to end call"
                );
            }
        }
    );
};

// Called when a user's LAST socket disconnects
export const handleUserDisconnect = async (
    io: Server,
    userId: string
) => {
    const disconnectedUserId = Number(userId);

    if (
        !Number.isSafeInteger(disconnectedUserId) ||
        disconnectedUserId <= 0
    ) {
        return;
    }

    const activeCalls = callService.getCallsForUser(
        disconnectedUserId
    );

    for (const activeCall of activeCalls) {
        clearCallTimer(activeCall.callId);

        let finalStatus: FinalCallStatus;

        if (activeCall.status === "ACCEPTED") {
            finalStatus = "FAILED";
        } else if (
            activeCall.callerId === disconnectedUserId
        ) {
            finalStatus = "CANCELLED";
        } else {
            finalStatus = "MISSED";
        }

        // Persist disconnect status.
        try {
            await backendApi.updateCallStatus(
                activeCall.callId,
                finalStatus
            );
        } catch (error) {
            logCallError(
                `Failed to persist disconnect status for ${activeCall.callId}`,
                error
            );
        }

        // Always clean up in-memory state.
        const endedCall = callService.endCall(
            activeCall.callId,
            disconnectedUserId
        );

        if (!endedCall) continue;

        const otherUserId =
            endedCall.callerId === disconnectedUserId
                ? endedCall.receiverId
                : endedCall.callerId;

        io.to(`user:${otherUserId}`).emit(
            "call:ended",
            {
                callId: endedCall.callId,
                endedBy: disconnectedUserId,
                reason: "DISCONNECTED",
            }
        );

        console.log(
            `[CALL] Call ${endedCall.callId} ended because user ${disconnectedUserId} disconnected (${finalStatus})`
        );
    }
};
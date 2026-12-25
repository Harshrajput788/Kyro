import type { Server, Socket } from "socket.io";

import { verifyConversationMembership } from "../services/conversation.service.js";
import { callService } from "../services/call.service.js";

import type {
    CallInitiatePayload,
    IncomingCallPayload,
} from "../types/call.types.js";

const CALL_TIMEOUT_MS = 30_000;

const callTimers = new Map<
    string,
    ReturnType<typeof setTimeout>
>();

const clearCallTimer = (callId: string) => {
    const timer = callTimers.get(callId);

    if (timer) {
        clearTimeout(timer);
        callTimers.delete(callId);
    }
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
                    socket.emit("call:error", {
                        message: "Invalid call details",
                    });
                    return;
                }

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
                    socket.emit("call:error", {
                        message: "Unauthorized call request",
                    });
                    return;
                }

                const call = callService.createCall({
                    conversationId,
                    callerId,
                    receiverId,
                    callType,
                });

                if (!call) {
                    socket.emit("call:error", {
                        code: "CALL_BUSY",
                        message:
                            "You or the other user is already in an active call.",
                    });

                    return;
                }

                // Start unanswered-call timeout
                const timer = setTimeout(() => {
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

                    const expiredCall = callService.endCall(
                        call.callId,
                        activeCall.callerId
                    );

                    callTimers.delete(call.callId);

                    if (!expiredCall) return;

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
                }, CALL_TIMEOUT_MS);

                callTimers.set(call.callId, timer);

                const incomingCall: IncomingCallPayload = {
                    callId: call.callId,
                    conversationId: call.conversationId,
                    callerId: call.callerId,
                    callType: call.callType,
                };

                io.to(`user:${receiverId}`).emit(
                    "call:incoming",
                    incomingCall
                );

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
                console.error("[CALL] Initiation error:", error);

                socket.emit("call:error", {
                    message: "Unable to initiate call",
                });
            }
        }
    );

    // Accept a call
    socket.on(
        "call:accept",
        (data: { callId: string }) => {
            try {
                if (
                    typeof data?.callId !== "string" ||
                    !data.callId.trim()
                ) {
                    socket.emit("call:error", {
                        message: "Invalid call ID",
                    });
                    return;
                }

                const call = callService.acceptCall(
                    data.callId,
                    currentUserId
                );

                if (!call) {
                    socket.emit("call:error", {
                        message: "Call not found or cannot be accepted",
                    });
                    return;
                }

                clearCallTimer(call.callId);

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
                console.error("[CALL] Accept error:", error);

                socket.emit("call:error", {
                    message: "Unable to accept call",
                });
            }
        }
    );

    // Reject a call
    socket.on(
        "call:reject",
        (data: { callId: string }) => {
            try {
                if (
                    typeof data?.callId !== "string" ||
                    !data.callId.trim()
                ) {
                    socket.emit("call:error", {
                        message: "Invalid call ID",
                    });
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
                    socket.emit("call:error", {
                        message: "Call not found or cannot be rejected",
                    });
                    return;
                }

                const call = callService.endCall(
                    data.callId,
                    currentUserId
                );

                if (!call) {
                    socket.emit("call:error", {
                        message: "Unable to reject call",
                    });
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
                console.error("[CALL] Reject error:", error);

                socket.emit("call:error", {
                    message: "Unable to reject call",
                });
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
                const call = callService.getCall(data?.callId);

                if (
                    !call ||
                    call.callerId !== currentUserId ||
                    call.status !== "ACCEPTED" ||
                    !data.offer ||
                    data.offer.type !== "offer" ||
                    typeof data.offer.sdp !== "string"
                ) {
                    socket.emit("call:error", {
                        message: "Invalid call offer",
                    });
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
                console.error("[CALL] Offer error:", error);

                socket.emit("call:error", {
                    message: "Unable to send call offer",
                });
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
                const call = callService.getCall(data?.callId);

                if (
                    !call ||
                    call.receiverId !== currentUserId ||
                    call.status !== "ACCEPTED" ||
                    !data.answer ||
                    data.answer.type !== "answer" ||
                    typeof data.answer.sdp !== "string"
                ) {
                    socket.emit("call:error", {
                        message: "Invalid call answer",
                    });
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
                console.error("[CALL] Answer error:", error);

                socket.emit("call:error", {
                    message: "Unable to send call answer",
                });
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
                const call = callService.getCall(data?.callId);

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
                    socket.emit("call:error", {
                        message: "Invalid ICE candidate",
                    });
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
                console.error(
                    "[CALL] ICE candidate error:",
                    error
                );

                socket.emit("call:error", {
                    message: "Unable to exchange ICE candidate",
                });
            }
        }
    );

    // End a call manually or after media failure
    socket.on(
        "call:end",
        (data: { callId: string }) => {
            try {
                if (
                    typeof data?.callId !== "string" ||
                    !data.callId.trim()
                ) {
                    socket.emit("call:error", {
                        message: "Invalid call ID",
                    });
                    return;
                }

                const call = callService.endCall(
                    data.callId,
                    currentUserId
                );

                if (!call) {
                    socket.emit("call:error", {
                        message: "Call not found or unauthorized",
                    });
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
                    `[CALL] User ${currentUserId} ended call ${call.callId}`
                );
            } catch (error) {
                console.error("[CALL] End error:", error);

                socket.emit("call:error", {
                    message: "Unable to end call",
                });
            }
        }
    );
};

// Called when a user's LAST socket disconnects
export const handleUserDisconnect = (
    io: Server,
    userId: string
) => {
    const disconnectedUserId = Number(userId);

    const activeCalls = callService.getCallsForUser(
        disconnectedUserId
    );

    for (const activeCall of activeCalls) {
        const endedCall = callService.endCall(
            activeCall.callId,
            disconnectedUserId
        );

        if (!endedCall) continue;

        clearCallTimer(endedCall.callId);

        const otherUserId =
            endedCall.callerId === disconnectedUserId
                ? endedCall.receiverId
                : endedCall.callerId;

        io.to(`user:${otherUserId}`).emit("call:ended", {
            callId: endedCall.callId,
            endedBy: disconnectedUserId,
            reason: "DISCONNECTED",
        });

        console.log(
            `[CALL] Call ${endedCall.callId} ended because user ${disconnectedUserId} disconnected`
        );
    }
};
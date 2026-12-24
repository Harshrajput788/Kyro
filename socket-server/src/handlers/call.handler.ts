import type { Server, Socket } from "socket.io";

import { verifyConversationMembership } from "../services/conversation.service.js";
import { callService } from "../services/call.service.js";

import type {
    CallInitiatePayload,
    IncomingCallPayload,
} from "../types/call.types.js";

export const registerCallHandlers = (
    io: Server,
    socket: Socket,
    userId: string
) => {
    socket.on(
        "call:initiate",
        async (data: CallInitiatePayload) => {
            try {
                const { conversationId, receiverId, callType } = data ?? {};

                const callerId = Number(userId);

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
    socket.on("call:accept", (data: { callId: string }) => {
        try {
            if (typeof data?.callId !== "string" || !data.callId.trim()) {
                socket.emit("call:error", {
                    message: "Invalid call ID",
                });
                return;
            }

            const call = callService.acceptCall(data.callId, Number(userId));

            if (!call) {
                socket.emit("call:error", {
                    message: "Call not found or cannot be accepted",
                });
                return;
            }

            io.to(`user:${call.callerId}`).emit("call:accepted", {
                callId: call.callId,
                receiverId: call.receiverId,
            });

            socket.emit("call:accepted:success", {
                callId: call.callId,
            });
        } catch (error) {
            console.error("[CALL] Accept error:", error);

            socket.emit("call:error", {
                message: "Unable to accept call",
            });
        }
    });

    socket.on("call:reject", (data: { callId: string }) => {
        try {
            if (typeof data?.callId !== "string" || !data.callId.trim()) {
                socket.emit("call:error", {
                    message: "Invalid call ID",
                });
                return;
            }

            const call = callService.endCall(data.callId, Number(userId));

            if (!call || call.receiverId !== Number(userId)) {
                socket.emit("call:error", {
                    message: "Call not found or cannot be rejected",
                });
                return;
            }

            io.to(`user:${call.callerId}`).emit("call:rejected", {
                callId: call.callId,
                receiverId: call.receiverId,
            });

            socket.emit("call:rejected:success", {
                callId: call.callId,
            });
        } catch (error) {
            console.error("[CALL] Reject error:", error);

            socket.emit("call:error", {
                message: "Unable to reject call",
            });
        }
    });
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
                    call.callerId !== Number(userId) ||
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

                io.to(`user:${call.receiverId}`).emit("call:offer", {
                    callId: call.callId,
                    offer: data.offer,
                });
            } catch (error) {
                console.error("[CALL] Offer error:", error);

                socket.emit("call:error", {
                    message: "Unable to send call offer",
                });
            }
        }
    );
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
                    call.receiverId !== Number(userId) ||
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

                io.to(`user:${call.callerId}`).emit("call:answer", {
                    callId: call.callId,
                    answer: data.answer,
                });
            } catch (error) {
                console.error("[CALL] Answer error:", error);

                socket.emit("call:error", {
                    message: "Unable to send call answer",
                });
            }
        }
    );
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
                    (call.callerId !== Number(userId) &&
                        call.receiverId !== Number(userId)) ||
                    !data.candidate ||
                    typeof data.candidate.candidate !== "string"
                ) {
                    socket.emit("call:error", {
                        message: "Invalid ICE candidate",
                    });
                    return;
                }

                const receiverId =
                    call.callerId === Number(userId)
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
                console.error("[CALL] ICE candidate error:", error);

                socket.emit("call:error", {
                    message: "Unable to exchange ICE candidate",
                });
            }
        }
    );
    socket.on("call:end", (data: { callId: string }) => {
        try {
            if (typeof data?.callId !== "string" || !data.callId.trim()) {
                socket.emit("call:error", {
                    message: "Invalid call ID",
                });
                return;
            }

            const call = callService.endCall(
                data.callId,
                Number(userId)
            );

            if (!call) {
                socket.emit("call:error", {
                    message: "Call not found or unauthorized",
                });
                return;
            }

            const otherUserId =
                call.callerId === Number(userId)
                    ? call.receiverId
                    : call.callerId;

            io.to(`user:${otherUserId}`).emit("call:ended", {
                callId: call.callId,
                endedBy: Number(userId),
            });

            socket.emit("call:ended:success", {
                callId: call.callId,
            });

            console.log(
                `[CALL] User ${userId} ended call ${call.callId}`
            );
        } catch (error) {
            console.error("[CALL] End error:", error);

            socket.emit("call:error", {
                message: "Unable to end call",
            });
        }
    });
};
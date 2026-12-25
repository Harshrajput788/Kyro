import { useCallback, useEffect, useRef, useState } from "react";

import { useSocket } from "@/provider/SocketProvider";
import { useAppDispatch, useAppSelector } from "@/store/hook";

import {
    clearCall,
    setCallError,
    setCallStatus,
} from "@/store/call/call.slice";

import type {
    CallAnswerPayload,
    CallIceCandidatePayload,
    CallOfferPayload,
} from "@/types/call.types";

export function useWebRTC() {
    const { socket } = useSocket();
    const dispatch = useAppDispatch();

    const { callId, callType } = useAppSelector(
        (state) => state.call
    );

    const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
    const localStreamRef = useRef<MediaStream | null>(null);
    const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

    const callIdRef = useRef<string | null>(callId);
    const callTypeRef = useRef(callType);

    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [isMicrophoneMuted, setIsMicrophoneMuted] = useState(false);
    const [isCameraDisabled, setIsCameraDisabled] = useState(false);

    useEffect(() => {
        callIdRef.current = callId;
        callTypeRef.current = callType;
    }, [callId, callType]);

    const cleanup = useCallback(() => {
        const peerConnection = peerConnectionRef.current;

        if (peerConnection) {
            peerConnection.ontrack = null;
            peerConnection.onicecandidate = null;
            peerConnection.onconnectionstatechange = null;
            peerConnection.close();
        }

        peerConnectionRef.current = null;

        localStreamRef.current?.getTracks().forEach((track) => {
            track.stop();
        });

        localStreamRef.current = null;
        pendingCandidatesRef.current = [];

        setLocalStream(null);
        setRemoteStream(null);
        setIsConnecting(false);
        setIsMicrophoneMuted(false);
        setIsCameraDisabled(false);
    }, []);

    const handleCallFailure = useCallback(
        (error: unknown, fallbackMessage: string) => {
            let message = fallbackMessage;

            if (error instanceof DOMException) {
                switch (error.name) {
                    case "NotAllowedError":
                    case "PermissionDeniedError":
                        message =
                            "Microphone or camera permission was denied. Please allow access in your browser settings.";
                        break;

                    case "NotFoundError":
                    case "DevicesNotFoundError":
                        message =
                            "No microphone or camera was found on your device.";
                        break;

                    case "NotReadableError":
                    case "TrackStartError":
                        message =
                            "Your microphone or camera is already being used by another application.";
                        break;

                    case "OverconstrainedError":
                        message =
                            "Your microphone or camera does not support the requested settings.";
                        break;

                    case "SecurityError":
                        message =
                            "Media access is blocked. Use HTTPS or localhost and check your browser permissions.";
                        break;
                }
            } else if (error instanceof Error) {
                message = error.message || fallbackMessage;
            }

            const activeCallId = callIdRef.current;

            if (activeCallId) {
                socket.emit("call:end", {
                    callId: activeCallId,
                });
            }

            cleanup();
            dispatch(clearCall());
            dispatch(setCallError(message));
        },
        [cleanup, dispatch, socket]
    );

    const getLocalMedia = useCallback(async () => {
        if (localStreamRef.current) {
            return localStreamRef.current;
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error(
                "Your browser does not support microphone and camera access. Use HTTPS or localhost."
            );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: callTypeRef.current === "VIDEO",
        });

        localStreamRef.current = stream;
        setLocalStream(stream);

        return stream;
    }, []);

    const flushPendingCandidates = useCallback(async () => {
        const peerConnection = peerConnectionRef.current;

        if (!peerConnection?.remoteDescription) return;

        const candidates = [...pendingCandidatesRef.current];
        pendingCandidatesRef.current = [];

        for (const candidate of candidates) {
            await peerConnection.addIceCandidate(
                new RTCIceCandidate(candidate)
            );
        }
    }, []);

    const createPeerConnection = useCallback(async () => {
        if (peerConnectionRef.current) {
            return peerConnectionRef.current;
        }

        setIsConnecting(true);

        const stream = await getLocalMedia();

        const peerConnection = new RTCPeerConnection({
            iceServers: [
                { urls: "stun:stun.l.google.com:19302" },
            ],
            iceCandidatePoolSize: 10,
        });

        peerConnectionRef.current = peerConnection;

        stream.getTracks().forEach((track) => {
            peerConnection.addTrack(track, stream);
        });

        peerConnection.ontrack = (event) => {
            const [incomingStream] = event.streams;

            if (incomingStream) {
                setRemoteStream(incomingStream);
            }
        };

        peerConnection.onicecandidate = (event) => {
            if (!event.candidate || !callIdRef.current) return;

            socket.emit("call:ice-candidate", {
                callId: callIdRef.current,
                candidate: event.candidate.toJSON(),
            });
        };

        peerConnection.onconnectionstatechange = () => {
            const state = peerConnection.connectionState;

            if (state === "connected") {
                setIsConnecting(false);
                dispatch(setCallStatus("CONNECTED"));
            }

            if (
                state === "failed" ||
                state === "disconnected" ||
                state === "closed"
            ) {
                setIsConnecting(false);
            }
        };

        return peerConnection;
    }, [dispatch, getLocalMedia, socket]);

    const createOffer = useCallback(async () => {
        try {
            const activeCallId = callIdRef.current;

            if (!activeCallId) {
                throw new Error("Call ID is missing.");
            }

            const peerConnection = await createPeerConnection();

            const offer = await peerConnection.createOffer();

            await peerConnection.setLocalDescription(offer);

            socket.emit("call:offer", {
                callId: activeCallId,
                offer,
            });
        } catch (error) {
            handleCallFailure(
                error,
                "Failed to create call offer."
            );
        }
    }, [createPeerConnection, handleCallFailure, socket]);

    const handleOffer = useCallback(
        async (data: CallOfferPayload) => {
            try {
                if (data.callId !== callIdRef.current) return;

                const peerConnection = await createPeerConnection();

                await peerConnection.setRemoteDescription(
                    new RTCSessionDescription(data.offer)
                );

                await flushPendingCandidates();

                const answer = await peerConnection.createAnswer();

                await peerConnection.setLocalDescription(answer);

                socket.emit("call:answer", {
                    callId: data.callId,
                    answer,
                });
            } catch (error) {
                handleCallFailure(
                    error,
                    "Failed to process call offer."
                );
            }
        },
        [
            createPeerConnection,
            flushPendingCandidates,
            handleCallFailure,
            socket,
        ]
    );

    const handleAnswer = useCallback(
        async (data: CallAnswerPayload) => {
            try {
                if (data.callId !== callIdRef.current) return;

                const peerConnection = peerConnectionRef.current;

                if (!peerConnection) return;

                await peerConnection.setRemoteDescription(
                    new RTCSessionDescription(data.answer)
                );

                await flushPendingCandidates();
            } catch (error) {
                handleCallFailure(
                    error,
                    "Failed to process call answer."
                );
            }
        },
        [flushPendingCandidates, handleCallFailure]
    );

    const handleIceCandidate = useCallback(
        async (data: CallIceCandidatePayload) => {
            try {
                if (data.callId !== callIdRef.current) return;

                const peerConnection = peerConnectionRef.current;

                if (!peerConnection?.remoteDescription) {
                    pendingCandidatesRef.current.push(data.candidate);
                    return;
                }

                await peerConnection.addIceCandidate(
                    new RTCIceCandidate(data.candidate)
                );
            } catch (error) {
                console.error("Failed to add ICE candidate:", error);
            }
        },
        []
    );

    const handleCallAccepted = useCallback(
        (data: { callId: string }) => {
            if (data.callId !== callIdRef.current) return;

            void createOffer();
        },
        [createOffer]
    );

    const handleCallTerminated = useCallback(
        (data?: { callId: string }) => {
            if (
                data?.callId &&
                data.callId !== callIdRef.current
            ) {
                return;
            }

            cleanup();
            dispatch(clearCall());
        },
        [cleanup, dispatch]
    );

    useEffect(() => {
        socket.on("call:accepted", handleCallAccepted);
        socket.on("call:offer", handleOffer);
        socket.on("call:answer", handleAnswer);
        socket.on("call:ice-candidate", handleIceCandidate);

        socket.on("call:ended", handleCallTerminated);
        socket.on("call:ended:success", handleCallTerminated);
        socket.on("call:rejected", handleCallTerminated);
        socket.on("call:rejected:success", handleCallTerminated);

        return () => {
            socket.off("call:accepted", handleCallAccepted);
            socket.off("call:offer", handleOffer);
            socket.off("call:answer", handleAnswer);
            socket.off("call:ice-candidate", handleIceCandidate);

            socket.off("call:ended", handleCallTerminated);
            socket.off("call:ended:success", handleCallTerminated);
            socket.off("call:rejected", handleCallTerminated);
            socket.off("call:rejected:success", handleCallTerminated);
        };
    }, [
        socket,
        handleCallAccepted,
        handleOffer,
        handleAnswer,
        handleIceCandidate,
        handleCallTerminated,
    ]);

    const toggleMicrophone = useCallback(() => {
        const tracks = localStreamRef.current?.getAudioTracks();

        if (!tracks?.length) return;

        const nextMuted = tracks[0].enabled;

        tracks.forEach((track) => {
            track.enabled = !nextMuted;
        });

        setIsMicrophoneMuted(nextMuted);
    }, []);

    const toggleCamera = useCallback(() => {
        const tracks = localStreamRef.current?.getVideoTracks();

        if (!tracks?.length) return;

        const nextDisabled = tracks[0].enabled;

        tracks.forEach((track) => {
            track.enabled = !nextDisabled;
        });

        setIsCameraDisabled(nextDisabled);
    }, []);

    const endMediaSession = useCallback(() => {
        cleanup();
    }, [cleanup]);

    return {
        localStream,
        remoteStream,
        isConnecting,
        isMicrophoneMuted,
        isCameraDisabled,
        toggleMicrophone,
        toggleCamera,
        endMediaSession,
    };
}
import { useEffect, useRef } from "react";
import {
    Mic,
    MicOff,
    PhoneOff,
    Video,
    VideoOff,
    UserRound,
} from "lucide-react";

import { useWebRTC } from "@/hooks/usewebRTC";
import { useSocket } from "@/provider/SocketProvider";

import { useAppDispatch, useAppSelector } from "@/store/hook";
import { clearCall } from "@/store/call/call.slice";

export default function CallSession() {
    const { socket } = useSocket();
    const dispatch = useAppDispatch();

    const {
        callId,
        callType,
        callStatus,
        error,
    } = useAppSelector((state) => state.call);

    const {
        localStream,
        remoteStream,
        isConnecting,
        isMicrophoneMuted,
        isCameraDisabled,
        toggleMicrophone,
        toggleCamera,
        endMediaSession,
    } = useWebRTC();

    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);
    const remoteAudioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        if (localVideoRef.current && localStream) {
            localVideoRef.current.srcObject = localStream;
        }
    }, [localStream]);

    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
        }
    }, [remoteStream]);

    useEffect(() => {
        if (remoteAudioRef.current && remoteStream) {
            remoteAudioRef.current.srcObject = remoteStream;

            void remoteAudioRef.current.play().catch((error) => {
                console.error("Remote audio playback failed:", error);
            });
        }
    }, [remoteStream, callType]);

    const handleEndCall = () => {
        if (callId && socket.connected) {
            socket.emit("call:end", { callId });
        }

        endMediaSession();
        dispatch(clearCall());
    };

    if (
        callStatus !== "OUTGOING" &&
        callStatus !== "CONNECTING" &&
        callStatus !== "CONNECTED"
    ) {
        return null;
    }

    const statusText =
        callStatus === "OUTGOING"
            ? "Calling... Waiting for answer"
            : callStatus === "CONNECTED"
              ? "Connected"
              : isConnecting
                ? "Connecting..."
                : "Waiting for connection...";

    return (
        <div className="fixed inset-0 z-[90] flex flex-col bg-[#09090b] text-white">
            <audio
                ref={remoteAudioRef}
                autoPlay
                playsInline
                className="hidden"
            />

            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                    <h2 className="text-lg font-semibold">
                        {callType === "VIDEO" ? "Video Call" : "Audio Call"}
                    </h2>

                    <p className="mt-1 text-sm text-zinc-400">
                        {statusText}
                    </p>
                </div>

                <div className="rounded-full bg-white/10 px-4 py-2 text-xs font-medium text-zinc-300">
                    {callStatus}
                </div>
            </div>

            {/* Call Content */}
            <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
                {callType === "VIDEO" ? (
                    <>
                        {remoteStream ? (
                            <video
                                ref={remoteVideoRef}
                                autoPlay
                                playsInline
                                className="h-full w-full rounded-xl bg-black object-contain"
                            />
                        ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-4 rounded-xl bg-zinc-900">
                                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-zinc-800">
                                    <UserRound size={42} />
                                </div>

                                <p className="text-sm text-zinc-400">
                                    {callStatus === "OUTGOING"
                                        ? "Waiting for the receiver..."
                                        : "Waiting for remote video..."}
                                </p>
                            </div>
                        )}

                        {localStream && (
                            <div className="absolute bottom-6 right-6 h-36 w-52 overflow-hidden rounded-xl border border-white/20 bg-zinc-900 shadow-xl">
                                <video
                                    ref={localVideoRef}
                                    autoPlay
                                    playsInline
                                    muted
                                    className="h-full w-full object-cover"
                                />

                                {isCameraDisabled && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                                        <VideoOff size={28} />
                                    </div>
                                )}

                                <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-xs">
                                    You
                                </span>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="flex flex-col items-center gap-5">
                        <div className="flex h-32 w-32 items-center justify-center rounded-full bg-zinc-800">
                            <UserRound size={56} />
                        </div>

                        <p className="text-lg font-medium">
                            {callStatus === "OUTGOING"
                                ? "Calling..."
                                : remoteStream
                                  ? "Audio stream received"
                                  : "Waiting for audio..."}
                        </p>
                    </div>
                )}

                {error && (
                    <div className="absolute top-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                        {error}
                    </div>
                )}
            </div>

            {/* Call Controls */}
            <div className="flex items-center justify-center gap-5 border-t border-white/10 px-6 py-8">
                <button
                    type="button"
                    onClick={toggleMicrophone}
                    disabled={!localStream}
                    className={`flex h-14 w-14 items-center justify-center rounded-full transition disabled:opacity-40 ${
                        isMicrophoneMuted
                            ? "bg-red-500"
                            : "bg-zinc-800 hover:bg-zinc-700"
                    }`}
                    title={isMicrophoneMuted ? "Unmute" : "Mute"}
                >
                    {isMicrophoneMuted ? (
                        <MicOff size={22} />
                    ) : (
                        <Mic size={22} />
                    )}
                </button>

                {callType === "VIDEO" && (
                    <button
                        type="button"
                        onClick={toggleCamera}
                        disabled={!localStream}
                        className={`flex h-14 w-14 items-center justify-center rounded-full transition disabled:opacity-40 ${
                            isCameraDisabled
                                ? "bg-red-500"
                                : "bg-zinc-800 hover:bg-zinc-700"
                        }`}
                        title={
                            isCameraDisabled
                                ? "Enable camera"
                                : "Disable camera"
                        }
                    >
                        {isCameraDisabled ? (
                            <VideoOff size={22} />
                        ) : (
                            <Video size={22} />
                        )}
                    </button>
                )}

                <button
                    type="button"
                    onClick={handleEndCall}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 transition hover:bg-red-700"
                    title="End call"
                >
                    <PhoneOff size={24} />
                </button>
            </div>
        </div>
    );
}
import { useState } from "react";
import { Phone, PhoneOff, Video } from "lucide-react";

import { useSocket } from "@/provider/SocketProvider";
import { useAppSelector } from "@/store/hook";

export default function IncomingCallDialog() {
    const { socket } = useSocket();

    const { incomingCall, callStatus } = useAppSelector(
        (state) => state.call
    );

    const [processing, setProcessing] = useState(false);

    if (!incomingCall || callStatus !== "INCOMING") {
        return null;
    }

    const handleAccept = () => {
        if (processing || !socket.connected) return;

        setProcessing(true);

        socket.emit("call:accept", {
            callId: incomingCall.callId,
        });
    };

    const handleReject = () => {
        if (processing || !socket.connected) return;

        setProcessing(true);

        socket.emit("call:reject", {
            callId: incomingCall.callId,
        });
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border bg-background p-6 shadow-2xl">
                <div className="flex flex-col items-center text-center">
                    <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                        {incomingCall.callType === "VIDEO" ? (
                            <Video size={32} className="text-primary" />
                        ) : (
                            <Phone size={32} className="text-primary" />
                        )}
                    </div>

                    <h2 className="text-xl font-semibold">
                        Incoming {incomingCall.callType.toLowerCase()} call
                    </h2>

                    <p className="mt-2 text-sm text-muted-foreground">
                        Caller ID: {incomingCall.callerId}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                        Someone is calling you...
                    </p>

                    <div className="mt-8 flex w-full items-center justify-center gap-8">
                        <button
                            type="button"
                            onClick={handleReject}
                            disabled={processing || !socket.connected}
                            className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive text-destructive-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                            aria-label="Reject call"
                            title="Reject call"
                        >
                            <PhoneOff size={23} />
                        </button>

                        <button
                            type="button"
                            onClick={handleAccept}
                            disabled={processing || !socket.connected}
                            className="flex h-14 w-14 items-center justify-center rounded-full bg-green-600 text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                            aria-label="Accept call"
                            title="Accept call"
                        >
                            <Phone size={23} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
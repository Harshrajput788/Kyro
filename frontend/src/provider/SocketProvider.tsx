import {
    createContext,
    useContext,
    useEffect,
    useState,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import { socket } from "@/config/socket";
import { useAppDispatch, useAppSelector } from "@/store/hook";

import {
    setCallId,
    setIncomingCall,
    setCallStatus,
    setCallError,
    clearCall,
} from "@/store/call/call.slice";

import {
    playCallSound,
    stopCallSound,
} from "@/utils/callSounds";

import type {
    IncomingCall,
    OutgoingCall,
} from "@/types/call.types";

type ConnectionStatus =
    | "CONNECTED"
    | "CONNECTING"
    | "DISCONNECTED";

export interface UserPresence {
    isOnline: boolean | null;
    lastSeen: number | null;
}

type PresenceMap = Record<string, UserPresence>;

interface SocketContextType {
    socket: typeof socket;
    isConnected: boolean;
    connectionStatus: ConnectionStatus;
    presence: PresenceMap;
    getUserPresence: (userId: string | number) => UserPresence;
}

const SocketContext = createContext<SocketContextType | null>(null);

interface SocketProviderProps {
    children: ReactNode;
}

function subscribeToSocket(callback: () => void) {
    socket.on("connect", callback);
    socket.on("disconnect", callback);
    socket.on("connect_error", callback);

    return () => {
        socket.off("connect", callback);
        socket.off("disconnect", callback);
        socket.off("connect_error", callback);
    };
}

function getSocketSnapshot(): ConnectionStatus {
    if (socket.connected) return "CONNECTED";
    if (socket.active) return "CONNECTING";

    return "DISCONNECTED";
}

function getServerSnapshot(): ConnectionStatus {
    return "DISCONNECTED";
}

function SocketProvider({ children }: SocketProviderProps) {
    const dispatch = useAppDispatch();

    const isAuthenticated = useAppSelector(
        (state) => state.auth.isAuthenticated
    );

    const [presence, setPresence] = useState<PresenceMap>({});

    const connectionStatus = useSyncExternalStore(
        subscribeToSocket,
        getSocketSnapshot,
        getServerSnapshot
    );

    const isConnected = connectionStatus === "CONNECTED";

    // Presence event listeners
    useEffect(() => {
        const handleUserOnline = (data: {
            userId: string | number;
        }) => {
            setPresence((previous) => ({
                ...previous,
                [data.userId]: {
                    isOnline: true,
                    lastSeen: null,
                },
            }));
        };

        const handleUserOffline = (data: {
            userId: string | number;
            lastSeen: number | null;
        }) => {
            setPresence((previous) => ({
                ...previous,
                [data.userId]: {
                    isOnline: false,
                    lastSeen: data.lastSeen,
                },
            }));
        };

        const handlePresenceSnapshot = (data: {
            userId: string | number;
            isOnline: boolean;
            lastSeen: number | null;
        }) => {
            setPresence((previous) => ({
                ...previous,
                [data.userId]: {
                    isOnline: data.isOnline,
                    lastSeen: data.lastSeen,
                },
            }));
        };

        const handleDisconnect = () => {
            setPresence((previous) => {
                const updated: PresenceMap = {};

                Object.entries(previous).forEach(([id, user]) => {
                    updated[id] = {
                        isOnline: null,
                        lastSeen: user.lastSeen,
                    };
                });

                return updated;
            });
        };

        socket.on("user:online", handleUserOnline);
        socket.on("user:offline", handleUserOffline);
        socket.on("presence:snapshot", handlePresenceSnapshot);
        socket.on("disconnect", handleDisconnect);

        return () => {
            socket.off("user:online", handleUserOnline);
            socket.off("user:offline", handleUserOffline);
            socket.off("presence:snapshot", handlePresenceSnapshot);
            socket.off("disconnect", handleDisconnect);
        };
    }, []);

    // WebRTC call signaling events and ringtone management
    useEffect(() => {
        const handleIncomingCall = (data: IncomingCall) => {
            dispatch(setIncomingCall(data));
            playCallSound("INCOMING");
        };

        const handleOutgoingCall = (data: OutgoingCall) => {
            dispatch(setCallId(data.callId));
            dispatch(setCallStatus("OUTGOING"));
            playCallSound("OUTGOING");
        };

        const handleCallAccepted = () => {
            stopCallSound();
            dispatch(setCallStatus("CONNECTING"));
        };

        const handleCallRejected = () => {
            stopCallSound();
            dispatch(clearCall());
        };

        const handleCallEnded = () => {
            stopCallSound();
            dispatch(clearCall());
        };

        const handleCallTimeout = () => {
            stopCallSound();
            console.log("Call timed out. Clearing call UI.");
            dispatch(clearCall());
        };

        const handleCallError = (data: {
            code?: string;
            message?: string;
        }) => {
            stopCallSound();

            if (data.code === "CALL_BUSY") {
                dispatch(clearCall());
            }

            dispatch(
                setCallError(
                    data.message ?? "Something went wrong with the call."
                )
            );
        };

        socket.on("call:incoming", handleIncomingCall);
        socket.on("call:outgoing", handleOutgoingCall);
        socket.on("call:accepted", handleCallAccepted);
        socket.on("call:accepted:success", handleCallAccepted);
        socket.on("call:rejected", handleCallRejected);
        socket.on("call:rejected:success", handleCallRejected);
        socket.on("call:ended", handleCallEnded);
        socket.on("call:ended:success", handleCallEnded);
        socket.on("call:timeout", handleCallTimeout);
        socket.on("call:error", handleCallError);

        return () => {
            socket.off("call:incoming", handleIncomingCall);
            socket.off("call:outgoing", handleOutgoingCall);
            socket.off("call:accepted", handleCallAccepted);
            socket.off("call:accepted:success", handleCallAccepted);
            socket.off("call:rejected", handleCallRejected);
            socket.off("call:rejected:success", handleCallRejected);
            socket.off("call:ended", handleCallEnded);
            socket.off("call:ended:success", handleCallEnded);
            socket.off("call:timeout", handleCallTimeout);
            socket.off("call:error", handleCallError);
        };
    }, [dispatch]);

    // Socket connection management
    useEffect(() => {
        const handleConnect = () => {
            console.log("Socket connected:", socket.id);
        };

        const handleDisconnect = (reason: string) => {
            console.log("Socket disconnected:", reason);
            stopCallSound();
        };

        const handleConnectError = (error: Error) => {
            console.error("Socket connection error:", error.message);
        };

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);

        if (isAuthenticated) {
            socket.connect();
        } else {
            socket.disconnect();

            // eslint-disable-next-line react-hooks/set-state-in-effect
            setPresence({});

            stopCallSound();
            dispatch(clearCall());
        }

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
        };
    }, [isAuthenticated, dispatch]);

    const getUserPresence = (
        userId: string | number
    ): UserPresence => {
        return (
            presence[String(userId)] ?? {
                isOnline: null,
                lastSeen: null,
            }
        );
    };

    return (
        <SocketContext.Provider
            value={{
                socket,
                isConnected,
                connectionStatus,
                presence,
                getUserPresence,
            }}
        >
            {children}
        </SocketContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket(): SocketContextType {
    const context = useContext(SocketContext);

    if (!context) {
        throw new Error(
            "useSocket must be used inside SocketProvider"
        );
    }

    return context;
}

export default SocketProvider;

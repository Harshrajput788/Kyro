import {
    createContext,
    useContext,
    useEffect,
    useState,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import { socket } from "@/config/socket";
import { useAppSelector } from "@/store/hook";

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

    useEffect(() => {
        const handleConnect = () => {
            console.log("Socket connected:", socket.id);
        };

        const handleDisconnect = (reason: string) => {
            console.log("Socket disconnected:", reason);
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
        }

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
        };
    }, [isAuthenticated]);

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
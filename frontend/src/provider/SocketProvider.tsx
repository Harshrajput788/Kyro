import {
    createContext,
    useContext,
    useEffect,
    useSyncExternalStore,
    type ReactNode,
} from "react";

import { socket } from "@/config/socket";

import { useAppSelector } from "@/store/hook";

interface SocketContextType {
    socket: typeof socket;
    isConnected: boolean;
}

const SocketContext = createContext<SocketContextType | null>(null);

interface SocketProviderProps {
    children: ReactNode;
}

// Subscribe to Socket.IO connection changes
function subscribeToSocket(callback: () => void) {
    socket.on("connect", callback);
    socket.on("disconnect", callback);

    return () => {
        socket.off("connect", callback);
        socket.off("disconnect", callback);
    };
}

function getSocketSnapshot() {
    return socket.connected;
}

function getServerSnapshot() {
    return false;
}

function SocketProvider({
    children,
}: SocketProviderProps) {
    const isAuthenticated = useAppSelector(
        (state) => state.auth.isAuthenticated
    );

    const isConnected = useSyncExternalStore(
        subscribeToSocket,
        getSocketSnapshot,
        getServerSnapshot
    );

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
        }

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);

            socket.disconnect();
        };
    }, [isAuthenticated]);

    return (
        <SocketContext.Provider value={{ socket, isConnected }}>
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
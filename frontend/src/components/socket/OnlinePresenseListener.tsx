import { useEffect } from "react";
import { useSocket } from "@/provider/SocketProvider";

export default function OnlinePresenceListener() {
    const { socket } = useSocket();

    useEffect(() => {
        const handleUserOnline = (data: { userId: string }) => {
            console.log("User came online:", data.userId);
        };

        const handleUserOffline = (data: { userId: string }) => {
            console.log("User went offline:", data.userId);
        };

        socket.on("user:online", handleUserOnline);
        socket.on("user:offline", handleUserOffline);

        return () => {
            socket.off("user:online", handleUserOnline);
            socket.off("user:offline", handleUserOffline);
        };
    }, [socket]);

    return null;
}
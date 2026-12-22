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

        const handleConversationJoined = (data: {
            conversationId: number;
        }) => {
            console.log("Successfully joined conversation:", data.conversationId);
        };

        const handleConversationError = (data: { message: string }) => {
            console.error("Conversation error:", data.message);
        };

        const handleNewMessage = (message: {
            id: number;
            conversationId: number;
            senderId: number;
            content: string;
        }) => {
            console.log("New message received:", message);
        };

        const handleMessageError = (data: { message: string }) => {
            console.error("Message error:", data.message);
        };

        socket.on("message:new", handleNewMessage);
        socket.on("message:error", handleMessageError);

        socket.on("user:online", handleUserOnline);
        socket.on("user:offline", handleUserOffline);

        socket.on("conversation:joined", handleConversationJoined);
        socket.on("conversation:error", handleConversationError);

        return () => {
            socket.off("user:online", handleUserOnline);
            socket.off("user:offline", handleUserOffline);

            socket.off("message:new", handleNewMessage);
            socket.off("message:error", handleMessageError);

            socket.off("conversation:joined", handleConversationJoined);
            socket.off("conversation:error", handleConversationError);
        };
    }, [socket]);

    return null;
}

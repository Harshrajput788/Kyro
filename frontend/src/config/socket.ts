import {io} from "socket.io-client";

const socketServerUrl = import.meta.env.VITE_SOCKET_SERVER_URL || "http://localhost:4000";

export const socket = io(socketServerUrl,{
    autoConnect:false,
    transports:["websocket"],
    withCredentials:true,
    reconnection:true,
    reconnectionAttempts:5,
    reconnectionDelay:1000,
});

import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;
let isConnecting = false;

export const connectSocket = () => {
    if (socket?.connected || isConnecting) return socket;

    isConnecting = true;
    socket = io("http://localhost:8000", { withCredentials: true });

    socket.on("connect", () => {
        isConnecting = false;
    });

    socket.on("connect_error", (error) => {
        isConnecting = false;
        console.log("Socket connect_error:", error.message);
    });

    socket.on("disconnect", (reason) => {
        console.log("Socket disconnected, reason:", reason);
    });

    return socket;
};

export const disconnectSocket = () => {
    socket?.disconnect();
    socket = null;
};

export const getSocket = () => socket;
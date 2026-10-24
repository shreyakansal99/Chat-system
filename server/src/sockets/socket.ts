import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";

const userSocketMap: Record<string, string> = {};
let ioInstance: Server | null = null;

export const getReceiverSocketId = (userId: string) => {
    return userSocketMap[userId];
};

const parseCookies = (cookieHeader: string): Record<string, string> => {
    return Object.fromEntries(
        cookieHeader.split(";").map((pair) => {
            const [key, ...rest] = pair.trim().split("=");
            return [key, decodeURIComponent(rest.join("="))];
        })
    );
};

export const initializeSocket = (io: Server) => {
    ioInstance = io;
    io.use((socket, next) => {
        try {
            const cookies = socket.handshake.headers.cookie;
            if (!cookies) return next(new Error("Unauthorized"));

            const parsedCookies = parseCookies(cookies);
            const token = parsedCookies.token;
            if (!token) return next(new Error("Unauthorized"));

            const decoded = jwt.verify(token, process.env.SECRET_KEY!) as jwt.JwtPayload;
            (socket as any).userId = decoded.userId;
            next();
        } catch (error) {
            next(new Error("Unauthorized"));
        }
    });

    io.on("connection", (socket: Socket) => {
        const userId = (socket as any).userId;

        if (userId) {
            userSocketMap[userId] = socket.id;
            // Tell EVERYONE the updated list of who's online
            io.emit("onlineUsers", Object.keys(userSocketMap));
        }

        socket.on("sendMessage", ({ receiverId, message }) => {
            const receiverSocketId = getReceiverSocketId(receiverId);
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("newMessage", message);
            }
        });

        socket.on("markAsRead", ({ conversationId, readerId, senderSocketId }) => {
            if (senderSocketId) {
                io.to(senderSocketId).emit("messagesRead", { conversationId, readerId });
            }
        });

        socket.on("disconnect", () => {
            if (userId) {
                delete userSocketMap[userId];
                io.emit("onlineUsers", Object.keys(userSocketMap));
            }
        });

        socket.on("typing", ({ conversationId, receiverIds }) => {
            receiverIds.forEach((receiverId: string) => {
                const socketId = getReceiverSocketId(receiverId);
                if (socketId) {
                    io.to(socketId).emit("userTyping", { conversationId, userId });
                }
            });
        });

        socket.on("stopTyping", ({ conversationId, receiverIds }) => {
            receiverIds.forEach((receiverId: string) => {
                const socketId = getReceiverSocketId(receiverId);
                if (socketId) {
                    io.to(socketId).emit("userStoppedTyping", { conversationId, userId });
                }
            });
        });

        socket.on("blockStatusChanged", ({ otherUserId }) => {
            const otherSocketId = getReceiverSocketId(otherUserId);
            if (otherSocketId) {
                io.to(otherSocketId).emit("blockStatusChanged", { userId });
            }
        });

        socket.on("messagesRead", ({ conversationId, readerId, senderIds }) => {
            senderIds.forEach((senderId: string) => {
                const senderSocketId = getReceiverSocketId(senderId);
                if (senderSocketId) {
                    io.to(senderSocketId).emit("messagesReadUpdate", { conversationId });
                }
            });
        });

        socket.on("messageDeleted", ({ receiverId, messageId }) => {
            const receiverSocketId = getReceiverSocketId(receiverId);
            if (receiverSocketId) {
                io.to(receiverSocketId).emit("messageDeletedUpdate", { messageId });
            }
        });

    });
};

export const getIO = () => ioInstance;
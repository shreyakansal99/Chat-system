import { z } from "zod";

export const sendMessageSchema = z.object({
    content: z
        .string()
        .min(1, "Message cannot be empty")
        .max(2000, "Message is too long"),
});

export type SendMessageInputState = z.infer<typeof sendMessageSchema>;

export type MessageStatus = "sent" | "delivered" | "read";
export type MessageType = "text" | "image" | "file";

export type Message = {
    id: string;
    conversationId: string;
    senderId: string;
    content: string;
    type: MessageType;
    status: MessageStatus;
    mediaUrl?: string;
    fileName?: string;
    isDeleted?: boolean;
    replyTo?: {
        id: string;
        content: string;
        senderId: string;
        type: MessageType;
        fileName?: string;
        isDeleted?: boolean;
    } | null;
    createdAt: string;
};
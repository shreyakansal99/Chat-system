import { z } from "zod";

export const startConversationSchema = z.object({
    otherUserId: z.string().min(1, "otherUserId is required"),
});

export type StartConversationInputState = z.infer<typeof startConversationSchema>;

export type Conversation = {
    id: string;
    otherUserId: string;
    username: string;
    nickname: string;
    profilePicture?: string;
    lastMessage: string;
    lastMessageAt?: string;
    time: string;
    unreadCount: number;
    isGroup: boolean;
    groupName?: string;
    groupDescription?: string;
    groupAdminId?: string;
    members?: { id: string; username: string; profilePicture?: string }[];
};
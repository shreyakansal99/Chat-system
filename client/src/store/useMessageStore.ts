import { create } from "zustand";
import axios from "axios";
import type { Message } from "@/schema/messageSchema";
import { getSocket } from "@/lib/socket";
import { useConversationStore } from "./useConversationStore";

const API_END_POINT = "http://localhost:8000/api/message";
axios.defaults.withCredentials = true;

type MessageState = {
    messages: Message[];
    loading: boolean;
    typingUsers: Record<string, string[]>; // conversationId -> array of userIds currently typing
    replyingTo: Message | null;

    fetchMessages: (conversationId: string) => Promise<void>;
    sendMessage: (conversationId: string, receiverIds: string[], content: string, replyToId?: string) => Promise<void>;
    receiveMessage: (message: any) => void;
    clearMessages: () => void;
    clearChat: (conversationId: string) => Promise<boolean>;
    markAsRead: (conversationId: string) => Promise<void>;
    setTyping: (conversationId: string, userId: string, isTyping: boolean) => void;
    sendMediaMessage: (conversationId: string, receiverIds: string[], file: File) => Promise<void>;
    deleteMessage: (messageId: string, receiverIds: string[]) => Promise<boolean>;
    setReplyingTo: (message: Message | null) => void;
};

// Normalizes a raw message from the backend (which has Mongoose's `_id`)
// into the shape our frontend `Message` type expects (`id`).
const normalizeMessage = (raw: any): Message => ({
    ...raw,
    id: raw._id ?? raw.id,
    replyTo: raw.replyTo
        ? { ...raw.replyTo, id: raw.replyTo._id ?? raw.replyTo.id }
        : null,
});

export const useMessageStore = create<MessageState>()((set) => ({
    messages: [],
    loading: false,
    typingUsers: {},
    replyingTo: null,

    fetchMessages: async (conversationId: string) => {
        try {
            set({ loading: true });
            const response = await axios.get(`${API_END_POINT}/${conversationId}`);
            if (response.data.success) {
                const normalized = response.data.messages.map(normalizeMessage);
                set({ messages: normalized, loading: false });
            }
        } catch (error) {
            console.log("Failed to fetch messages:", error);
            set({ loading: false });
        }
    },

    sendMessage: async (conversationId: string, receiverIds: string[], content: string, replyToId?: string) => {
        try {
            const response = await axios.post(`${API_END_POINT}/send`, { conversationId, content, replyTo: replyToId });
            if (response.data.success) {
                const newMessage = normalizeMessage(response.data.message);
                set((state) => ({ messages: [...state.messages, newMessage] }));
                useConversationStore.getState().updateLastMessage(conversationId, content);

                const socket = getSocket();
                receiverIds.forEach((receiverId) => {
                    socket?.emit("sendMessage", { receiverId, message: newMessage });
                });
            }
        } catch (error) {
            console.log("Failed to send message:", error);
        }
    },

    receiveMessage: (message: any) => {
        const normalized = normalizeMessage(message);
        set((state) => {
            if (state.messages.some((m) => m.id === normalized.id)) return state;
            return { messages: [...state.messages, normalized] };
        });

        const conversationStore = useConversationStore.getState();
        conversationStore.updateLastMessage(normalized.conversationId, normalized.content);

        // Only bump unread count if this message isn't for the currently-open conversation
        if (conversationStore.selectedConversation?.id !== normalized.conversationId) {
            conversationStore.incrementUnread(normalized.conversationId);
        }
    },

    clearMessages: () => {
        set({ messages: [] });
    },

    clearChat: async (conversationId: string) => {
        try {
            const response = await axios.delete(`${API_END_POINT}/${conversationId}/clear`);
            if (response.data.success) {
                set({ messages: [] }); // wipe local state so the screen clears instantly
                return true;
            }
            return false;
        } catch (error) {
            console.log("Failed to clear chat:", error);
            return false;
        }
    },

    markAsRead: async (conversationId: string) => {
        try {
            await axios.patch(`${API_END_POINT}/${conversationId}/mark-read`);
            await useMessageStore.getState().fetchMessages(conversationId);
        } catch (error) {
            console.log("Failed to mark as read:", error);
        }
    },

    setTyping: (conversationId: string, userId: string, isTyping: boolean) => {
        set((state) => {
            const current = state.typingUsers[conversationId] ?? [];
            const updated = isTyping
                ? [...new Set([...current, userId])]
                : current.filter((id) => id !== userId);
            return { typingUsers: { ...state.typingUsers, [conversationId]: updated } };
        });
    },

    sendMediaMessage: async (conversationId: string, receiverIds: string[], file: File) => {
        try {
            const formData = new FormData();
            formData.append("conversationId", conversationId);
            formData.append("file", file);

            const response = await axios.post(`${API_END_POINT}/send-media`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            if (response.data.success) {
                const newMessage = normalizeMessage(response.data.message);
                set((state) => ({ messages: [...state.messages, newMessage] }));
                useConversationStore.getState().updateLastMessage(
                    conversationId,
                    newMessage.type === "image" ? "Photo" : `File: ${newMessage.fileName}`
                );

                const socket = getSocket();
                receiverIds.forEach((receiverId) => {
                    socket?.emit("sendMessage", { receiverId, message: newMessage });
                });
            }
        } catch (error) {
            console.log("Failed to send media:", error);
        }
    },

    deleteMessage: async (messageId: string, receiverIds: string[]) => {
        try {
            const response = await axios.delete(`${API_END_POINT}/${messageId}`);

            if (response.data.success) {
                set((state) => ({
                    messages: state.messages.map((m) =>
                        m.id === messageId
                            ? { ...m, content: "This message was deleted", isDeleted: true, mediaUrl: undefined, fileName: undefined, type: "text" as const }
                            : m
                    ),
                }));

                const socket = getSocket();
                receiverIds.forEach((receiverId) => {
                    socket?.emit("messageDeleted", { receiverId, messageId });
                });

                return true;
            }
            return false;
        } catch (error: any) {
            console.log("Failed to delete message:", error);
            return false;
        }
    },

    setReplyingTo: (message: Message | null) => set({ replyingTo: message }),

}));
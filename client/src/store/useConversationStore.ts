import { create } from "zustand";
import axios from "axios";
import type { Conversation } from "@/schema/conversationSchema";
import { formatConversationTime } from "@/lib/formatTime";

const API_END_POINT = "http://localhost:8000/api/conversation";
axios.defaults.withCredentials = true;

type ConversationState = {
    conversations: Conversation[];
    selectedConversation: Conversation | null;
    loading: boolean;

    fetchConversations: (currentUserId: string) => Promise<void>;
    findOrCreateConversation: (currentUserId: string, otherUserId: string) => Promise<Conversation | null>;
    selectConversation: (conversation: Conversation | null) => void;
    clearConversations: () => void;
    updateLastMessage: (conversationId: string, lastMessage: string) => void;
    removeConversation: (conversationId: string) => Promise<boolean>;
    markConversationRead: (conversationId: string) => void;
    createGroup: (groupName: string, memberIds: string[], currentUserId: string, groupDescription?: string,
        groupPictureFile?: File | null) => Promise<Conversation | null>;
    leaveGroup: (conversationId: string) => Promise<boolean>;
    updateGroup: (conversationId: string, currentUserId: string,
        data: { groupName?: string; groupDescription?: string; groupPictureFile?: File | null }) => Promise<boolean>;
    incrementUnread: (conversationId: string) => void;
    addMembers: (conversationId: string, memberIds: string[], currentUserId: string) => Promise<boolean>;
    removeMember: (conversationId: string, memberId: string, currentUserId: string) => Promise<boolean>;
};

const mapConversation = (raw: any, currentUserId: string): Conversation => {
    if (raw.isGroup) {
        return {
            id: raw._id,
            otherUserId: "",
            username: "",
            nickname: raw.groupName ?? "Group",
            profilePicture: raw.groupPicture,
            lastMessage: raw.lastMessage ?? "",
            time: formatConversationTime(raw.lastMessageAt),
            unreadCount: raw.unreadCount ?? 0,
            isGroup: true,
            groupName: raw.groupName,
            groupDescription: raw.groupDescription,
            groupAdminId: raw.groupAdmin?.toString() ?? raw.groupAdmin,
            members: raw.participants.map((p: any) => ({
                id: p._id,
                username: p.username,
                profilePicture: p.profilePicture,
            })),
        };
    }

    const otherUser = raw.participants.find(
        (p: any) => String(p._id) !== String(currentUserId)
    );

    return {
        id: raw._id,
        otherUserId: otherUser?._id ?? "",
        username: otherUser?.username ?? "",
        nickname: otherUser?.username?.replace("@", "") ?? "",
        profilePicture: otherUser?.profilePicture,
        lastMessage: raw.lastMessage ?? "",
        time: formatConversationTime(raw.lastMessageAt),
        unreadCount: raw.unreadCount ?? 0,
        isGroup: false,
    };
};

export const useConversationStore = create<ConversationState>()((set, get) => ({
    conversations: [],
    selectedConversation: null,
    loading: false,

    fetchConversations: async (currentUserId: string) => {
        try {
            set({ loading: true });
            const response = await axios.get(`${API_END_POINT}/my-conversations`);

            if (response.data.success) {
                const mapped = response.data.conversations.map((c: any) =>
                    mapConversation(c, currentUserId)
                );
                set({ conversations: mapped, loading: false });
            }
        } catch (error) {
            console.log("Failed to load conversations:", error);
            set({ loading: false });
        }
    },

    findOrCreateConversation: async (currentUserId: string, otherUserId: string) => {
        const existing = get().conversations.find((c) => c.otherUserId === otherUserId);
        if (existing) {
            set({ selectedConversation: existing });
            return existing;
        }

        try {
            const response = await axios.post(`${API_END_POINT}/find-or-create`, {
                otherUserId,
            });

            if (response.data.success) {
                const newConversation = mapConversation(response.data.conversation, currentUserId);

                set((state) => ({
                    conversations: [newConversation, ...state.conversations],
                    selectedConversation: newConversation,
                }));

                return newConversation;
            }
            return null;
        } catch (error) {
            console.log("Failed to create conversation:", error);
            return null;
        }
    },

    selectConversation: (conversation: Conversation | null) => {
        set({ selectedConversation: conversation });
    },

    clearConversations: () => {
        set({ conversations: [], selectedConversation: null });
    },

    updateLastMessage: (conversationId: string, lastMessage: string) => {
        set((state) => ({
            conversations: state.conversations.map((c) =>
                c.id === conversationId
                    ? { ...c, lastMessage, time: formatConversationTime(new Date().toISOString()) }
                    : c
            ),
        }));
    },

    removeConversation: async (conversationId: string) => {
        try {
            const response = await axios.delete(`${API_END_POINT}/${conversationId}/remove`);
            if (response.data.success) {
                set((state) => ({
                    conversations: state.conversations.filter((c) => c.id !== conversationId),
                    selectedConversation:
                        state.selectedConversation?.id === conversationId ? null : state.selectedConversation,
                }));
                return true;
            }
            return false;
        } catch (error) {
            console.log("Failed to remove conversation:", error);
            return false;
        }
    },

    markConversationRead: (conversationId: string) => {
        set((state) => ({
            conversations: state.conversations.map((c) =>
                c.id === conversationId ? { ...c, unreadCount: 0 } : c
            ),
        }));
    },

    createGroup: async (groupName: string, memberIds: string[], currentUserId: string, groupDescription?: string, groupPictureFile?: File | null) => {
        try {
            const formData = new FormData();
            formData.append("groupName", groupName);
            formData.append("memberIds", JSON.stringify(memberIds));
            if (groupDescription) formData.append("groupDescription", groupDescription);
            if (groupPictureFile) formData.append("groupPicture", groupPictureFile);

            const response = await axios.post(`${API_END_POINT}/create-group`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            if (response.data.success) {
                const newGroup = mapConversation(response.data.conversation, currentUserId);
                set((state) => ({
                    conversations: [newGroup, ...state.conversations],
                    selectedConversation: newGroup,
                }));
                return newGroup;
            }
            return null;
        } catch (error) {
            console.log("Failed to create group:", error);
            return null;
        }
    },

    leaveGroup: async (conversationId: string) => {
        try {
            const response = await axios.post(`${API_END_POINT}/${conversationId}/leave`);
            if (response.data.success) {
                set((state) => ({
                    conversations: state.conversations.filter((c) => c.id !== conversationId),
                    selectedConversation:
                        state.selectedConversation?.id === conversationId ? null : state.selectedConversation,
                }));
                return true;
            }
            return false;
        } catch (error) {
            console.log("Failed to leave group:", error);
            return false;
        }
    },

    updateGroup: async (
        conversationId: string,
        currentUserId: string,
        data: { groupName?: string; groupDescription?: string; groupPictureFile?: File | null }
    ) => {
        try {
            const formData = new FormData();
            if (data.groupName !== undefined) formData.append("groupName", data.groupName);
            if (data.groupDescription !== undefined) formData.append("groupDescription", data.groupDescription);
            if (data.groupPictureFile) formData.append("groupPicture", data.groupPictureFile);

            const response = await axios.put(`${API_END_POINT}/${conversationId}/update-group`, formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            if (response.data.success) {
                const updated = mapConversation(response.data.conversation, currentUserId);
                set((state) => ({
                    conversations: state.conversations.map((c) => (c.id === conversationId ? updated : c)),
                    selectedConversation:
                        state.selectedConversation?.id === conversationId ? updated : state.selectedConversation,
                }));
                return true;
            }
            return false;
        } catch (error) {
            console.log("Failed to update group:", error);
            return false;
        }
    },

    incrementUnread: (conversationId: string) => {
        set((state) => ({
            conversations: state.conversations.map((c) =>
                c.id === conversationId ? { ...c, unreadCount: c.unreadCount + 1 } : c
            ),
        }));
    },

    addMembers: async (conversationId: string, memberIds: string[], currentUserId: string) => {
        try {
            const response = await axios.post(`${API_END_POINT}/${conversationId}/add-members`, { memberIds });
            if (response.data.success) {
                const updated = mapConversation(response.data.conversation, currentUserId);
                set((state) => ({
                    conversations: state.conversations.map((c) => (c.id === conversationId ? updated : c)),
                    selectedConversation:
                        state.selectedConversation?.id === conversationId ? updated : state.selectedConversation,
                }));
                return true;
            }
            return false;
        } catch (error) {
            console.log("Failed to add members:", error);
            return false;
        }
    },

    removeMember: async (conversationId: string, memberId: string, currentUserId: string) => {
        try {
            const response = await axios.post(`${API_END_POINT}/${conversationId}/remove-member`, { memberId });
            if (response.data.success) {
                const updated = mapConversation(response.data.conversation, currentUserId);
                set((state) => ({
                    conversations: state.conversations.map((c) => (c.id === conversationId ? updated : c)),
                    selectedConversation:
                        state.selectedConversation?.id === conversationId ? updated : state.selectedConversation,
                }));
                return true;
            }
            return false;
        } catch (error) {
            console.log("Failed to remove member:", error);
            return false;
        }
    },

}));
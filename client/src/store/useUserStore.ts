import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import axios from "axios";
import { toast } from "sonner";
import type { LoginInputState, SignupInputState } from "@/schema/userSchema";
import { useConversationStore } from "./useConversationStore";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import { getSocket } from "@/lib/socket";

const API_END_POINT = "http://localhost:8000/api/user";
axios.defaults.withCredentials = true;

type User = {
  _id: string;
  username: string;
  email: string;
  isEmailVerified: boolean;
  bio?: string;
  profilePicture?: string;
};

export type SearchUser = {
  _id: string;
  username: string;
  bio?: string;
  profilePicture?: string;
};

type UserState = {
  user: User | null;
  isAuthenticated: boolean;
  isCheckingAuth: boolean;
  loading: boolean;
  onlineUsers: string[];
  blockStatus: Record<string, { iBlockedThem: boolean; theyBlockedMe: boolean }>;
  viewedProfile: { username: string; bio?: string; profilePicture?: string } | null;

  signup: (input: SignupInputState) => Promise<boolean>;
  login: (input: LoginInputState) => Promise<boolean>;
  verifyEmail: (otp: string) => Promise<boolean>;
  checkAuthentication: () => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  updateProfile: (data: { bio?: string; profilePictureFile?: File | null }) => Promise<boolean>;
  searchUser: (username: string) => Promise<SearchUser | null>;
  setOnlineUsers: (userIds: string[]) => void;
  deleteAccount: () => Promise<boolean>;
  blockUser: (userId: string) => Promise<boolean>;
  unblockUser: (userId: string) => Promise<boolean>;
  fetchBlockStatus: (otherUserId: string) => Promise<void>;
  fetchUserProfile: (userId: string) => Promise<void>;
  clearViewedProfile: () => void;
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isCheckingAuth: true,
      loading: false,
      onlineUsers: [],
      blockStatus: {},
      viewedProfile: null,

      signup: async (input: SignupInputState) => {
        try {
          set({ loading: true });
          const response = await axios.post(`${API_END_POINT}/signup`, input, {
            headers: { "Content-Type": "application/json" },
          });

          if (response.data.success) {
            toast.success(response.data.message);
            useConversationStore.getState().clearConversations();
            set({ loading: false, user: response.data.user, isAuthenticated: true });
            connectSocket();
            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Signup failed");
          set({ loading: false });
          return false;
        }
      },

      login: async (input: LoginInputState) => {
        try {
          set({ loading: true });
          const response = await axios.post(`${API_END_POINT}/login`, input, {
            headers: { "Content-Type": "application/json" },
          });

          if (response.data.success) {
            toast.success(response.data.message);
            useConversationStore.getState().clearConversations();
            set({ loading: false, user: response.data.user, isAuthenticated: true });
            connectSocket();
            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Login failed");  // <-- this line
          set({ loading: false });
          return false;
        }
      },

      verifyEmail: async (otp: string) => {
        try {
          set({ loading: true });
          const response = await axios.post(`${API_END_POINT}/verify-email`, { otp });

          if (response.data.success) {
            toast.success(response.data.message);
            set({ loading: false, user: response.data.user });
            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Verification failed");
          set({ loading: false });
          return false;
        }
      },

      checkAuthentication: async () => {
        try {
          set({ isCheckingAuth: true });
          const response = await axios.get(`${API_END_POINT}/check-auth`);
          if (response.data.success) {
            set({ user: response.data.user, isAuthenticated: true, isCheckingAuth: false });
            connectSocket(); // <-- is this actually here?
          }
        } catch (error) {
          set({ user: null, isAuthenticated: false, isCheckingAuth: false });
          useConversationStore.getState().clearConversations();
        }
      },

      logout: async () => {
        try {
          const response = await axios.post(`${API_END_POINT}/logout`);
          if (response.data.success) {
            toast.success(response.data.message);
            set({ user: null, isAuthenticated: false });
            useConversationStore.getState().clearConversations();
            disconnectSocket();
          }
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Logout failed");
        }
      },

      changePassword: async (currentPassword: string, newPassword: string) => {
        try {
          set({ loading: true });
          const response = await axios.post(`${API_END_POINT}/change-password`, {
            currentPassword,
            newPassword,
          });

          if (response.data.success) {
            toast.success(response.data.message);
            set({ loading: false });
            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to change password");
          set({ loading: false });
          return false;
        }
      },

      updateProfile: async (data: { bio?: string; profilePictureFile?: File | null }) => {
        try {
          set({ loading: true });

          const formData = new FormData();
          if (data.bio !== undefined) formData.append("bio", data.bio);
          if (data.profilePictureFile) formData.append("profilePicture", data.profilePictureFile);

          const response = await axios.put(`${API_END_POINT}/update-profile`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });

          if (response.data.success) {
            toast.success(response.data.message);
            set({ loading: false, user: response.data.user });
            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to update profile");
          set({ loading: false });
          return false;
        }
      },

      searchUser: async (username: string) => {
        try {
          const response = await axios.get(`${API_END_POINT}/search`, {
            params: { username },
          });

          if (response.data.success) {
            return response.data.user;
          }
          return null;
        } catch (error: any) {
          return null; // 404/not found — UserSearch.tsx will show "User not found"
        }
      },

      setOnlineUsers: (userIds: string[]) => set({ onlineUsers: userIds }),

      deleteAccount: async () => {
        try {
          set({ loading: true });
          const response = await axios.delete(`${API_END_POINT}/delete-account`);

          if (response.data.success) {
            toast.success(response.data.message);
            set({ user: null, isAuthenticated: false, loading: false });
            useConversationStore.getState().clearConversations();
            disconnectSocket();
            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to delete account");
          set({ loading: false });
          return false;
        }
      },

      blockUser: async (userId: string) => {
        try {
          const response = await axios.post(`${API_END_POINT}/block`, { userIdToBlock: userId });
          if (response.data.success) {
            toast.success(response.data.message);
            await useUserStore.getState().fetchBlockStatus(userId);

            const socket = getSocket();
            socket?.emit("blockStatusChanged", { otherUserId: userId }); // notify them live

            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to block user");
          return false;
        }
      },

      unblockUser: async (userId: string) => {
        try {
          const response = await axios.post(`${API_END_POINT}/unblock`, { userIdToUnblock: userId });
          if (response.data.success) {
            toast.success(response.data.message);
            await useUserStore.getState().fetchBlockStatus(userId);

            const socket = getSocket();
            socket?.emit("blockStatusChanged", { otherUserId: userId }); // notify them live

            return true;
          }
          return false;
        } catch (error: any) {
          toast.error(error.response?.data?.message || "Failed to unblock user");
          return false;
        }
      },

      fetchBlockStatus: async (otherUserId: string) => {
        try {
          const response = await axios.get(`${API_END_POINT}/block-status/${otherUserId}`);
          if (response.data.success) {
            set((state) => ({
              blockStatus: {
                ...state.blockStatus,
                [otherUserId]: {
                  iBlockedThem: response.data.iBlockedThem,
                  theyBlockedMe: response.data.theyBlockedMe,
                },
              },
            }));
          }
        } catch (error) {
          console.log("Failed to fetch block status:", error);
        }
      },

      fetchUserProfile: async (userId: string) => {
        try {
          const response = await axios.get(`${API_END_POINT}/profile/${userId}`);
          if (response.data.success) {
            set({ viewedProfile: response.data.user });
          }
        } catch (error) {
          console.log("Failed to fetch profile:", error);
        }
      },

      clearViewedProfile: () => set({ viewedProfile: null }),

    }),
    {
      name: "chat-app-user",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
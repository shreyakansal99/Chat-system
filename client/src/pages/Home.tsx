import { useEffect, useState } from "react";

import ChatArea from "../components/chats/right_sidebar/ChatArea";
import ChatNavbar from "../components/chats/ChatNavbar";
import ConversationSidebar from "../components/chats/left_sidebar/ConversationSidebar";

import { useUserStore, type SearchUser } from "@/store/useUserStore";
import { useConversationStore } from "@/store/useConversationStore";

import { getSocket } from "@/lib/socket";
import { useMessageStore } from "@/store/useMessageStore";

export default function Home() {
  const { user, setOnlineUsers } = useUserStore();
  const { conversations, selectedConversation, fetchConversations, findOrCreateConversation, 
    selectConversation, markConversationRead} = useConversationStore();

  const { fetchMessages, clearMessages, receiveMessage, markAsRead } = useMessageStore();
  const { setTyping } = useMessageStore();

  const [sidebarWidth, setSidebarWidth] = useState(340);

  // Load this user's conversations once we know who they are
  useEffect(() => {
    if (user) {
      fetchConversations(user._id);
    }
  }, [user]);

  // Load message history + mark as read whenever the selected conversation changes
  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
      markAsRead(selectedConversation.id);
    } else {
      clearMessages();
    }
  }, [selectedConversation]);

  // Listen for incoming real-time messages + online users list
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    if (!socket) return;

    socket.on("newMessage", (message) => {
      console.log("Received newMessage:", message);
      receiveMessage(message);
    });

    socket.on("onlineUsers", (userIds: string[]) => {
      console.log("Received online users:", userIds);
      setOnlineUsers(userIds);
    });

    socket.on("userTyping", ({ conversationId, userId }) => {
      setTyping(conversationId, userId, true);
    });

    socket.on("userStoppedTyping", ({ conversationId, userId }) => {
      setTyping(conversationId, userId, false);
    });

    socket.on("blockStatusChanged", ({ userId }) => {
      useUserStore.getState().fetchBlockStatus(userId);
    });

    socket.on("messagesReadUpdate", ({ conversationId }) => {
      if (selectedConversation?.id === conversationId) {
        fetchMessages(conversationId);
      }
    });

    socket.on("messageDeletedUpdate", ({ messageId }: { messageId: string }) => {
      useMessageStore.setState((state) => ({
        messages: state.messages.map((m) =>
          m.id === messageId
            ? { ...m, content: "This message was deleted", isDeleted: true, mediaUrl: undefined, fileName: undefined, type: "text" as const }
            : m
        ),
      }));
    });

    return () => {
      socket.off("newMessage");
      socket.off("onlineUsers");
      socket.off("userTyping");
      socket.off("userStoppedTyping");
      socket.off("messageDeletedUpdate");
    };
  }, [user]);

  const handleAddConversation = async (searchUser: SearchUser) => {
    if (!user) return;
    await findOrCreateConversation(user._id, searchUser._id);
  };

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
      markAsRead(selectedConversation.id);
      markConversationRead(selectedConversation.id); // add this
    } else {
      clearMessages();
    }
  }, [selectedConversation]);

  return (
    <main className="relative flex h-screen flex-col overflow-hidden bg-background text-foreground animate-in fade-in duration-300">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/[0.03] via-transparent to-transparent" />

      <ChatNavbar />

      <div className="relative flex min-h-0 flex-1">
        <ConversationSidebar
          conversations={conversations}
          selectedConversation={selectedConversation}
          onSelectConversation={selectConversation}
          onAddConversation={handleAddConversation}
          onGoHome={() => selectConversation(null)}
          width={sidebarWidth}
          onWidthChange={setSidebarWidth}
        />

        <ChatArea
          conversation={selectedConversation}
          onBack={() => selectConversation(null)}
        />
      </div>
    </main>
  );
}
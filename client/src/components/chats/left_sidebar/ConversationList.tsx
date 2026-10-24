import { UserRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { Skeleton } from "../../ui/skeleton";

import type { Conversation } from "@/schema/conversationSchema";
import { useUserStore } from "@/store/useUserStore";
import { useConversationStore } from "@/store/useConversationStore";

interface ConversationListProps {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  onSelectConversation: (conversation: Conversation) => void;
}

export default function ConversationList({conversations, selectedConversation, onSelectConversation}: ConversationListProps) {
  const { onlineUsers } = useUserStore();
  const { loading } = useConversationStore();

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-3">
        <p className="text-sm font-semibold">Conversations</p>
      </div>

      {loading ? (
        <div className="space-y-1 px-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg p-3">
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-36" />
              </div>
            </div>
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-primary/10">
            <UserRound className="size-6 text-primary" />
          </div>
          <p className="text-sm font-medium">No conversations yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Search for someone by username to start chatting.
          </p>
        </div>
      ) : (
        <div className="px-2 pb-4">
          {conversations.map((conversation) => {
            const hasUnread = conversation.unreadCount > 0;
            const isSelected = selectedConversation?.id === conversation.id;

            return (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onSelectConversation(conversation)}
                className={`group flex w-full items-center gap-3 rounded-lg border-l-[3px] p-3 text-left transition-colors ${
                  isSelected
                    ? "border-primary bg-primary/10"
                    : "border-transparent hover:bg-primary/5"
                }`}
              >
                <div className="relative">
                  <Avatar className="size-11 ring-2 ring-primary/50 transition-transform duration-200 group-hover:scale-110">
                    <AvatarImage src={conversation.profilePicture} alt={conversation.nickname} />
                    <AvatarFallback>
                      {conversation.nickname.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {onlineUsers.includes(conversation.otherUserId) && (
                    <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-background bg-green-500" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate text-sm ${hasUnread ? "font-semibold text-foreground" : "font-medium"}`}>
                      {conversation.nickname}
                    </p>

                    <span className={`shrink-0 text-[11px] ${hasUnread ? "font-medium text-primary" : "text-muted-foreground"}`}>
                      {conversation.time}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate text-xs ${hasUnread ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                      {conversation.lastMessage}
                    </p>

                    {hasUnread && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground shadow-sm shadow-primary/40">
                        {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
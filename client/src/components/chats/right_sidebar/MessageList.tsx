import { useEffect, useRef, useState } from "react";

import type { Conversation } from "@/schema/conversationSchema";
import { useMessageStore } from "@/store/useMessageStore";
import { useUserStore } from "@/store/useUserStore";
import { formatDateDivider } from "@/lib/formatTime";

import MessageBubble from "./MessageBubble";
import TypingIndicator from "./TypingIndicator";
import { Skeleton } from "../../ui/skeleton";

interface MessageListProps {
  conversation: Conversation;
}

export default function MessageList({ conversation, }: MessageListProps) {
  const { user } = useUserStore();
  const bottomRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const { messages, typingUsers, setReplyingTo, loading } = useMessageStore();

  const filteredMessages = messages.filter((message) => message.conversationId === conversation.id);

  const typingUserIds = typingUsers[conversation.id] ?? [];
  const typingUsernames = conversation.isGroup
    ? typingUserIds
      .map((id) => conversation.members?.find((m) => m.id === id)?.username.replace("@", "") ?? "")
      .filter(Boolean)
    : typingUserIds.length > 0 ? [conversation.nickname] : [];

  const receiverIds = conversation.isGroup
    ? (conversation.members ?? []).filter((m) => m.id !== user?._id).map((m) => m.id)
    : [conversation.otherUserId];

  const lastFiveIds = new Set(filteredMessages.slice(-5).map((m) => m.id));

  const scrollToMessage = (messageId: string) => {
    const el = messageRefs.current[messageId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setHighlightedId(messageId);
      setTimeout(() => setHighlightedId(null), 700);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [filteredMessages.length, typingUserIds.length]);

  const groups: { label: string; messages: typeof filteredMessages }[] = [];

  filteredMessages.forEach((message) => {
    const label = formatDateDivider(message.createdAt);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.label === label) {
      lastGroup.messages.push(message);
    } else {
      groups.push({ label, messages: [message] });
    }
  });

  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto">
        <div className="flex min-h-full flex-col justify-end gap-3 px-4 py-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={`flex ${i % 3 === 0 ? "justify-end" : "justify-start"}`}
            >
              <Skeleton
                className="h-10 rounded-2xl"
                style={{ width: `${140 + (i % 4) * 40}px` }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="flex min-h-full flex-col justify-end px-4 py-6">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="mx-auto mb-4 mt-2 w-fit rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
              {group.label}
            </div>

            <div className="space-y-3">
              {group.messages.map((message, index) => {
                const isOwnMessage = String(message.senderId) === String(user?._id);
                const prevMessage = group.messages[index - 1];
                const isNewSender = !prevMessage || prevMessage.senderId !== message.senderId;
                const sender = conversation.members?.find((m) => m.id === message.senderId);

                const canDelete =
                  isOwnMessage &&
                  !message.isDeleted &&
                  message.status !== "read" &&
                  lastFiveIds.has(message.id);

                return (
                  <div
                    key={message.id}
                    ref={(el) => { messageRefs.current[message.id] = el; }}
                    className={`animate-in fade-in slide-in-from-bottom-2 rounded-lg duration-300 ${highlightedId === message.id ? "bg-primary/5" : "transition-colors"
                      }`}
                  >
                    <MessageBubble
                      message={message}
                      isOwnMessage={isOwnMessage}
                      showSenderInfo={conversation.isGroup && !isOwnMessage && isNewSender}
                      senderName={sender?.username.replace("@", "")}
                      senderPicture={sender?.profilePicture}
                      receiverIds={receiverIds}
                      canDelete={canDelete}
                      onReply={setReplyingTo}
                      onJumpToReply={scrollToMessage}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <TypingIndicator typingUsernames={typingUsernames} showLabel={conversation.isGroup} />
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
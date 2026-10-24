import { MessageCircle } from "lucide-react";
import ChatHeader from "./ChatHeader";
import MessageList from "./MessageList";
import MessageComposer from "./MessageComposer";
import type { Conversation } from "@/schema/conversationSchema";

interface ChatAreaProps {
  conversation: Conversation | null;
  onBack: () => void;
}

export default function ChatArea({ conversation, onBack }: ChatAreaProps) {
  if (!conversation) {
    return (
      <section className="hidden min-w-0 flex-1 items-center justify-center bg-background md:flex">
        <div className="px-6 text-center">
          <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-full bg-primary/10">
            <MessageCircle className="size-9 text-primary" />
          </div>
          <h2 className="text-lg font-semibold">Select a conversation</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Choose someone from your conversations to start chatting.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="flex min-w-0 flex-1 flex-col bg-background">
      <ChatHeader conversation={conversation} onBack={onBack}/>
      <MessageList conversation={conversation} />
      <MessageComposer conversation={conversation} />
    </section>
  );
}
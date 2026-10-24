import { useState } from "react";

import { Separator } from "../../ui/separator";
import UserSearch from "./UserSearch";
import ConversationList from "./ConversationList";
import NavRail from "./NavRail";
import CreateGroupDialog from "./CreateGroupDialog";

import type { Conversation } from "@/schema/conversationSchema";
import type { SearchUser } from "@/store/useUserStore";

interface ConversationSidebarProps {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  onSelectConversation: (conversation: Conversation) => void;
  onAddConversation: (user: SearchUser) => void;
  onGoHome: () => void;
  width: number;
  onWidthChange: (width: number) => void;
}

export default function ConversationSidebar({ conversations, selectedConversation, onSelectConversation, onAddConversation, 
  onGoHome, width, onWidthChange}: ConversationSidebarProps) {
  const [createGroupOpen, setCreateGroupOpen] = useState(false);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);

    const startX = event.clientX;
    const startWidth = width;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const newWidth = Math.min(
        320,
        Math.max(260, startWidth + moveEvent.clientX - startX),
      );
      onWidthChange(newWidth);
    };

    const handlePointerUp = () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  };

  return (
    <div className="relative flex h-full shrink-0 ">
      <NavRail onNewGroup={() => setCreateGroupOpen(true)} onGoHome={onGoHome}/>

      <aside
        className={`relative flex h-full shrink-0 flex-col border-r border-border bg-background ${selectedConversation ? "hidden md:flex" : "flex"
          }`}
        style={{ width: `${width}px` }}
      >
        <UserSearch onAddConversation={onAddConversation} onSelectGroup={onSelectConversation}/>

        <Separator />

        <ConversationList
          conversations={conversations}
          selectedConversation={selectedConversation}
          onSelectConversation={onSelectConversation}
        />

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize conversations sidebar"
          className="absolute right-0 top-0 hidden h-full w-1 cursor-col-resize md:block"
          onPointerDown={handlePointerDown}
        />
      </aside>

      <CreateGroupDialog open={createGroupOpen} onOpenChange={setCreateGroupOpen} />
      <div className="absolute inset-y-0 right-0 w-[2px] bg-primary/40 transition-all duration-300 group-hover/rail:bg-gradient-to-b group-hover/rail:from-transparent group-hover/rail:via-primary group-hover/rail:to-transparent" />
    </div>
  );
}
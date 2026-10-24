import { FileText, Image, Paperclip, Send, Smile, Mic, X} from "lucide-react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import { useTheme } from "@/context/ThemeContext";
import { useState, useEffect, useRef } from "react";
import { getSocket } from "@/lib/socket";
import { useUserStore } from "@/store/useUserStore";

import { Input } from "../../ui/input";
import { Button } from "../../ui/button";
import { Popover, PopoverContent, PopoverTrigger} from "../../ui/popover";

import type { Conversation } from "@/schema/conversationSchema";
import { useMessageStore } from "@/store/useMessageStore";

interface MessageComposerProps {
    conversation: Conversation;
}

export default function MessageComposer({conversation,}: MessageComposerProps) {
    const [message, setMessage] = useState("");
    const { user, blockStatus, fetchBlockStatus } = useUserStore();

    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingRef = useRef(false);

    const { sendMessage, sendMediaMessage, replyingTo, setReplyingTo } = useMessageStore();
    const photoInputRef = useRef<HTMLInputElement>(null);
    const documentInputRef = useRef<HTMLInputElement>(null);

    const { theme } = useTheme();
    const [emojiOpen, setEmojiOpen] = useState(false);

    const handleEmojiClick = (emojiData: { emoji: string }) => {
        setMessage((prev) => prev + emojiData.emoji);
        setEmojiOpen(false);
    };

    const receiverIds = conversation.isGroup
        ? (conversation.members ?? []).filter((m) => m.id !== user?._id).map((m) => m.id)
        : [conversation.otherUserId];

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setMessage(event.target.value);

        const socket = getSocket();
        if (!socket || !user) {
            return;
        }

        if (!isTypingRef.current) {
            isTypingRef.current = true;
            socket.emit("typing", { conversationId: conversation.id, receiverIds });
        }

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

        typingTimeoutRef.current = setTimeout(() => {
            isTypingRef.current = false;
            socket.emit("stopTyping", { conversationId: conversation.id, receiverIds });
        }, 2000);
    };

    const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.size > 10 * 1024 * 1024) {
            alert("File must be under 10MB");
            return;
        }

        await sendMediaMessage(conversation.id, receiverIds, file);
        event.target.value = "";
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmedMessage = message.trim();
        if (!trimmedMessage) return;

        const socket = getSocket();
        if (isTypingRef.current && socket) {
            isTypingRef.current = false;
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            socket.emit("stopTyping", { conversationId: conversation.id, receiverIds });
        }

        await sendMessage(conversation.id, receiverIds, trimmedMessage, replyingTo?.id);
        setReplyingTo(null);
        setMessage("");
    };

    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        };
    }, []);

    useEffect(() => {
        if (!conversation.isGroup && conversation.otherUserId) {
            fetchBlockStatus(conversation.otherUserId);
        }
    }, [conversation.otherUserId, conversation.isGroup]);

    const status = conversation.isGroup ? undefined : blockStatus[conversation.otherUserId];
    const isBlocked = status?.iBlockedThem || status?.theyBlockedMe || false;

    if (isBlocked) {
        return (
            <div className="shrink-0 border-t border-border p-4 text-center text-sm text-muted-foreground">
                You can't send messages to this user.
            </div>
        );
    }

    return (
        <div className="shrink-0 border-t border-border p-3">
            {replyingTo && (
                <div className="flex items-center justify-between border-t border-border bg-muted/50 px-3 py-2">
                    <div className="min-w-0">
                        <p className="text-xs font-medium text-primary">Replying to</p>
                        <p className="truncate text-xs text-muted-foreground">
                            {replyingTo.isDeleted ? "Deleted message" : replyingTo.content || "Media"}
                        </p>
                    </div>
                    <button type="button" onClick={() => setReplyingTo(null)} aria-label="Cancel reply">
                        <X className="size-4 text-muted-foreground" />
                    </button>
                </div>
            )}
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <Popover>
                    <PopoverTrigger
                        type="button"
                        className="shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                        aria-label="Attach file"
                    >
                        <Paperclip className="size-5" />
                    </PopoverTrigger>

                    <PopoverContent side="top" align="start" className="w-48 border-primary/20 p-2">
                        <input
                            ref={photoInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileSelected}
                        />
                        <input
                            ref={documentInputRef}
                            type="file"
                            accept=".pdf,.doc,.docx,.txt,.xlsx,.csv"
                            className="hidden"
                            onChange={handleFileSelected}
                        />

                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => photoInputRef.current?.click()}
                            className="group w-full justify-start gap-3 hover:bg-primary/10 hover:text-primary"
                        >
                            <Image className="size-4 transition-transform group-hover:scale-125" />
                            <span>Photo</span>
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => documentInputRef.current?.click()}
                            className="group w-full justify-start gap-3 hover:bg-primary/10 hover:text-primary"
                        >
                            <FileText className="size-4 transition-transform group-hover:scale-125" />
                            <span>Document</span>
                        </Button>
                    </PopoverContent>
                </Popover>

                <div className="relative min-w-0 flex-1">
                    <Input
                        value={message}
                        onChange={handleChange}
                        placeholder="Type a message..."
                        className="pr-10"
                        aria-label="Type a message"
                    />

                    <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
                        <PopoverTrigger
                            type="button"   
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                            aria-label="Add emoji"
                        >
                            <Smile className="size-4" />
                        </PopoverTrigger>

                        <PopoverContent side="top" align="end" className="w-auto border-primary/20 p-0">
                            <EmojiPicker
                                onEmojiClick={handleEmojiClick}
                                theme={theme === "dark" ? Theme.DARK : Theme.LIGHT}
                                height={350}
                                width={300}
                            />
                        </PopoverContent>
                    </Popover>
                </div>

                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => console.log("Voice recording - coming soon")}
                    aria-label="Record voice message"
                >
                    <Mic className="size-5" />
                </Button>

                <Button
                    type="submit"
                    variant="default"
                    size="icon"
                    disabled={!message.trim()}
                    aria-label="Send message"
                >
                    <Send className="size-5" />
                </Button>
            </form>
        </div>
    );
}
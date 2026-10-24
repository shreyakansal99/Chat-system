import { Circle, FileText, Trash2, Reply } from "lucide-react";
import { formatMessageTime } from "@/lib/formatTime";

import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, 
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,} from "../../ui/alert-dialog";
import { useMessageStore } from "@/store/useMessageStore";
import type { Message } from "@/schema/messageSchema";

interface MessageBubbleProps {
  message: Message;
  isOwnMessage: boolean;
  showSenderInfo?: boolean;
  senderName?: string;
  senderPicture?: string;
  receiverIds: string[];
  canDelete: boolean;
  onReply: (message: Message) => void;
  onJumpToReply: (messageId: string) => void;
}

export default function MessageBubble({ message, isOwnMessage, showSenderInfo, senderName, senderPicture, 
  receiverIds, canDelete, onReply, onJumpToReply,}: MessageBubbleProps) {
  const { deleteMessage } = useMessageStore();
  const time = formatMessageTime(message.createdAt);

  const handleConfirmDelete = async () => {
    await deleteMessage(message.id, receiverIds);
  };

  const renderContent = () => {
    if (message.isDeleted) {
      return (
        <span className={`italic ${isOwnMessage ? "text-white/80" : "text-muted-foreground"}`}>
          This message was deleted
        </span>
      );
    }

    if (message.type === "image" && message.mediaUrl) {
      return (
        <img
          src={message.mediaUrl}
          alt="Sent image"
          className="max-w-full rounded-lg"
          style={{ maxHeight: 300 }}
        />
      );
    }

    if (message.type === "file" && message.mediaUrl) {
      return (
        <a
          href={message.mediaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 underline"
        >
          <FileText className="size-4" />
          {message.fileName}
        </a>
      );
    }

    return <span className="break-words">{message.content}</span>;
  };

  return (
    <div className={`group flex items-end gap-2 ${isOwnMessage ? "justify-end" : "justify-start"}`}>
      {!isOwnMessage && showSenderInfo && (
        <Avatar className="size-7 shrink-0">
          <AvatarImage src={senderPicture} alt={senderName} />
          <AvatarFallback className="text-[10px]">
            {senderName?.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      )}
      {!isOwnMessage && !showSenderInfo && <div className="size-7 shrink-0" />}

      <div className={`max-w-[75%] ${isOwnMessage ? "items-end" : "items-start"} flex flex-col`}>
        {!isOwnMessage && showSenderInfo && senderName && (
          <span className="mb-0.5 ml-1 text-xs font-medium text-muted-foreground">
            {senderName}
          </span>
        )}

        <div className="flex items-center gap-1">
          {!isOwnMessage && !message.isDeleted && (
            <button
              type="button"
              onClick={() => onReply(message)}
              aria-label="Reply"
              className="opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Reply className="size-3.5 text-muted-foreground hover:text-foreground" />
            </button>
          )}

          {canDelete && (
            <AlertDialog>
              <AlertDialogTrigger
                aria-label="Delete message"
                className="flex size-6 items-center justify-center rounded-md bg-destructive/10 text-destructive opacity-0 transition-opacity hover:bg-destructive/20 group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this message?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will delete the message for everyone in this conversation. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleConfirmDelete}
                    className="bg-destructive/10 text-destructive hover:bg-destructive/20"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {isOwnMessage && !message.isDeleted && (
            <button
              type="button"
              onClick={() => onReply(message)}
              aria-label="Reply"
              className="opacity-0 transition-opacity group-hover:opacity-100"
            >
              <Reply className="size-3.5 text-muted-foreground hover:text-foreground" />
            </button>
          )}

          <div
            className={`rounded-2xl px-4 py-2.5 text-sm shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.4)] ${isOwnMessage
                ? "rounded-br-md bg-gradient-to-br from-primary to-primary/85 text-primary-foreground"
                : "rounded-bl-md bg-muted text-foreground"
              }`}
          >
            {message.replyTo && (
              <button
                type="button"
                onClick={() => onJumpToReply(message.replyTo!.id)}
                className="mb-1.5 block w-full rounded-md border-l-2 border-current/50 bg-black/10 px-2 py-1 text-left text-xs opacity-80 transition-opacity hover:opacity-100"
              >
                <p className="truncate font-medium">
                  {message.replyTo.isDeleted ? "Deleted message" : message.replyTo.content || "Media"}
                </p>
              </button>
            )}

            {isOwnMessage ? (
              <div className="flex items-end justify-between gap-3">
                {renderContent()}

                {!message.isDeleted && (
                  <Circle className={`mb-0.5 size-2 shrink-0 ${message.status === "read" ? "fill-current" : ""}`}
                  />
                )}
              </div>
            ) : (
              renderContent()
            )}
          </div>
        </div>

        <span className="mt-1 text-[10px] text-muted-foreground">{time}</span>
      </div>
    </div>
  );
}
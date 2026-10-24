interface TypingIndicatorProps {
  typingUsernames: string[];
  showLabel?: boolean;
}

export default function TypingIndicator({ typingUsernames, showLabel = true }: TypingIndicatorProps) {
  if (typingUsernames.length === 0) return null;

  const label =
    typingUsernames.length === 1
      ? `${typingUsernames[0]} is typing...`
      : `${typingUsernames.slice(0, -1).join(", ")} and ${typingUsernames[typingUsernames.length - 1]} are typing...`;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 mt-4 flex items-center gap-2 duration-200">
      {showLabel && (
        <span className="text-xs font-medium text-primary">{label}</span>
      )}

      <div className="flex h-6 items-center gap-1 rounded-2xl rounded-bl-md bg-primary/10 px-2">
        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
        <span className="size-1.5 animate-bounce rounded-full bg-primary" />
      </div>
    </div>
  );
}
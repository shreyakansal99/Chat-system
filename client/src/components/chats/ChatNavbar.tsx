import { MessageCircle, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";

import ThemeToggle from "@/components/common/ThemeToggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/store/useUserStore";

export default function ChatNavbar() {
  const navigate = useNavigate();
  const { user } = useUserStore();

  const initials = user?.username
    ? user.username.replace("@", "").slice(0, 2).toUpperCase()
    : "??";

  return (
    <header className="group/nav relative flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      {/* Logo */}
      <div className="flex items-center gap-2 text-lg font-semibold tracking-tight">
        <span className="relative flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_4px_10px_-2px] shadow-primary/50">
          <MessageCircle className="size-4 fill-current" />
        </span>
        Chat System
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Profile Picture */}
        <button
          type="button"
          className="group rounded-full p-1 transition-transform hover:scale-110"
          onClick={() => navigate("/profile")}
          aria-label="Go to profile"
        >
          <Avatar className="size-9 ring-2 ring-transparent transition-all group-hover:ring-primary/30">
            <AvatarImage src={user?.profilePicture} alt={user?.username} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </button>

        {/* Theme */}
        <ThemeToggle />

        {/* Settings */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 rounded-full ring-2 ring-transparent transition-all hover:scale-110 hover:ring-primary/30"
          aria-label="Settings"
          onClick={() => navigate("/settings")}
        >
          <Settings className="size-5" />
        </Button>
      </div>

      {/* Bottom accent line — solid by default, fades in from center on navbar hover */}
      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-primary/40 transition-all duration-300 group-hover/nav:bg-gradient-to-r group-hover/nav:from-transparent group-hover/nav:via-primary group-hover/nav:to-transparent" />
    </header>
  );
}
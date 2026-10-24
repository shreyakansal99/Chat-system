import { Home, UsersRound } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface NavRailProps {
  onNewGroup: () => void;
  onGoHome: () => void;
}

export default function NavRail({ onNewGroup, onGoHome }: NavRailProps) {
  const navigate = useNavigate();

  const handleHomeClick = () => {
    onGoHome();
    navigate("/");
  };

  const items = [
    { icon: Home, label: "Home", onClick: handleHomeClick },
    { icon: UsersRound, label: "New Group", onClick: onNewGroup },
    // Future items go here, same shape: { icon, label, onClick }
  ];

  return (
    <nav className="group/rail relative z-10 flex h-full shrink-0 flex-col gap-1 border-r border-border bg-muted/30 py-4 transition-all duration-200 ease-in-out w-14 hover:w-44">
      {items.map(({ icon: Icon, label, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          aria-label={label}
          className="group/item mx-2 flex items-center gap-3 overflow-hidden rounded-xl px-3 py-2.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
        >
          <Icon className="size-5 shrink-0 transition-transform duration-150 group-hover/item:scale-125" />
          <span className="whitespace-nowrap text-sm opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100">
            {label}
          </span>
        </button>
      ))}

      {/* Right accent line — solid by default, fades in from center on rail hover */}
      <div className="absolute inset-y-0 right-0 w-[2px] bg-primary/40 transition-all duration-300 group-hover/rail:bg-gradient-to-b group-hover/rail:from-transparent group-hover/rail:via-primary group-hover/rail:to-transparent" />
    </nav>
  );
}
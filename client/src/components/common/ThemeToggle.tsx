import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTheme } from "@/context/ThemeContext";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="rounded-full ring-2 ring-transparent transition-all hover:scale-110 hover:ring-primary/30"
    >
      {theme === "light" ? <Moon /> : <Sun />}
    </Button>
  );
}
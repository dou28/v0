import { Moon, Sun, Monitor } from "lucide-react";
import { Button } from "./ui/button";
import { useEffect, useState } from "react";
import { motion } from "motion/react";

interface ThemeToggleProps {
  userTheme?: "light" | "dark" | "system";
  onThemeChange?: (theme: "light" | "dark" | "system") => void;
}

export function ThemeToggle({ userTheme, onThemeChange }: ThemeToggleProps) {
  const [theme, setTheme] = useState<"light" | "dark" | "system">(userTheme || "system");

  // Synchroniser avec les props
  useEffect(() => {
    if (userTheme) setTheme(userTheme);
  }, [userTheme]);

  // Appliquer le thème directement sur l'élément racine (HTML)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");

    if (theme === "system") {
      const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    // Cycle simple : Clair -> Sombre -> Système
    const themes: ("light" | "dark" | "system")[] = ["light", "dark", "system"];
    const currentIndex = themes.indexOf(theme);
    const nextTheme = themes[(currentIndex + 1) % themes.length];
    
    setTheme(nextTheme);
    if (onThemeChange) onThemeChange(nextTheme);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className="relative rounded-full hover:bg-accent/50 transition-all text-muted-foreground hover:text-foreground h-10 w-10 overflow-hidden"
    >
      <motion.div
        key={theme}
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -20, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="flex items-center justify-center"
      >
        {theme === "light" && <Sun className="h-5 w-5 text-yellow-500" />}
        {theme === "dark" && <Moon className="h-5 w-5 text-indigo-400" />}
        {theme === "system" && <Monitor className="h-5 w-5 text-slate-400" />}
      </motion.div>
      <span className="sr-only">Changer de thème ({theme})</span>
    </Button>
  );
}
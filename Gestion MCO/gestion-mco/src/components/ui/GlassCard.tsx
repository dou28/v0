/**
 * Composant Card avec Glassmorphism uniforme
 * Règle 200 : Utilise backdrop-blur-md bg-white/10 border border-white/20
 */

import * as React from "react";
import { cn } from "./utils";

interface GlassCardProps extends React.ComponentProps<"div"> {
  variant?: "default" | "strong" | "subtle";
}

/**
 * Composant Card avec effet glassmorphism uniforme
 * Règle 200 : backdrop-blur-md bg-white/10 border border-white/20
 */
export function GlassCard({ 
  className, 
  variant = "default",
  ...props 
}: GlassCardProps) {
  const variantClasses = {
    default: "backdrop-blur-md bg-white/10 border border-white/20",
    strong: "backdrop-blur-xl bg-white/15 border border-white/30",
    subtle: "backdrop-blur-sm bg-white/5 border border-white/10",
  };

  return (
    <div
      data-slot="glass-card"
      className={cn(
        "rounded-xl shadow-lg",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}

export function GlassCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 p-6", className)}
      {...props}
    />
  );
}

export function GlassCardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return (
    <h3
      className={cn("text-2xl font-semibold leading-none tracking-tight", className)}
      {...props}
    />
  );
}

export function GlassCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export function GlassCardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("p-6 pt-0", className)} {...props} />
  );
}

export function GlassCardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center p-6 pt-0", className)}
      {...props}
    />
  );
}

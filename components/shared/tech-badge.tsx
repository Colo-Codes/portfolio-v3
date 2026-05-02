import { cn } from "@/lib/utils"

interface TechBadgeProps {
  tech: string
  className?: string
  variant?: "default" | "outline"
}

export function TechBadge({ tech, className, variant = "default" }: TechBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono transition-colors",
        variant === "default"
          ? "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
          : "border border-border text-muted-foreground hover:border-primary/50 hover:text-primary",
        className
      )}
    >
      {tech}
    </span>
  )
}

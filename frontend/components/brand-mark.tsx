import { cn } from "@/lib/utils"

interface BrandMarkProps {
  className?: string
  size?: "sm" | "md" | "lg"
}

export function BrandMark({ className, size = "md" }: BrandMarkProps) {
  const sizeClass =
    size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-2xl"
  return (
    <span
      className={cn(
        "font-mono font-semibold tracking-[-0.04em] inline-flex items-baseline gap-[0.1em]",
        sizeClass,
        className,
      )}
    >
      <span>rival</span>
      <span className="text-brand">.</span>
    </span>
  )
}

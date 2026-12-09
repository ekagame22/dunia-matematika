import * as React from "react"

import { cn } from "@/lib/utils"

// v6.0 — sama dengan Input: latar sumuran yang ikut tema, fokus = border
// brand + latar permukaan + outline global (ring fokus lama dihapus).
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-surface aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive flex field-sizing-content min-h-16 w-full rounded-xl border bg-inset/60 px-3 py-2 text-base transition-[color,background-color,border-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }

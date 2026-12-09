import * as React from "react"

import { cn } from "@/lib/utils"

// v6.0 — kolom isian "sumuran": latar inset lembut yang IKUT TEMA
// (bukan transparan), sehingga batas kolom terlihat jelas di kartu putih
// maupun di kartu gelap. Saat fokus: border brand + latar naik ke permukaan
// (terang) + outline global dari globals.css — kelas ring fokus lama
// dihapus supaya penanda fokus tidak dobel.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground border-input flex h-9 w-full min-w-0 rounded-xl border bg-inset/60 px-3 py-1 text-base transition-[color,background-color,border-color,box-shadow] file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-ring focus-visible:bg-surface",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }

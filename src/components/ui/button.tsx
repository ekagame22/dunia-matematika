import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// v6.0 — KANON TOMBOL "SAPPHIRE & INK" (satu bahasa untuk seluruh situs):
//   • radius seragam rounded-xl
//   • AKSI UTAMA (default) = gradien sapphire pekat + teks putih. Seluruh
//     titik gradien lulus AA untuk putih (#1976d2 = 4,60:1 titik terang),
//     di mode terang MAUPUN gelap — jadi tombol "Masuk Kelas", "Login",
//     "Mulai" dan kanvas CTA beranda kini identik.
//   • kedalaman berlapis navy (shadow-brand): menebal saat hover,
//     kembali tipis saat ditekan + sedikit mengecil (active:scale)
//   • success = sapphire solid (aksi utama kedua: simpan, kirim)
//   • FOKUS KEYBOARD hanya dari SATU sumber — outline global di
//     globals.css. Kelas ring fokus lama dihapus supaya tidak dobel.
//   • cursor-pointer eksplisit (Tailwind v4 mengembalikan tombol ke
//     cursor:default, terasa "mati" di desktop)
const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-bold transition-[background-color,border-color,color,transform,box-shadow,filter] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 disabled:active:scale-100 disabled:shadow-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-brand text-white shadow-brand hover:brightness-110 hover:shadow-lg active:shadow-brand",
        success:
          "bg-emerald-600 text-white shadow-brand hover:bg-emerald-700 hover:shadow-lg active:shadow-brand",
        destructive:
          "bg-destructive text-white shadow-xs hover:bg-destructive/90 hover:shadow-sm active:shadow-xs dark:bg-rose-700 dark:hover:bg-rose-600",
        outline:
          "border border-slate-300 bg-surface text-slate-700 transition-[background-color,border-color,color,transform,box-shadow] hover:border-emerald-400 hover:text-emerald-700 hover:shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-600 dark:hover:text-emerald-300",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80 hover:shadow-xs",
        ghost:
          "transition-[background-color,color,transform] hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50 dark:hover:text-white",
        link: "text-primary underline-offset-4 hover:underline dark:text-emerald-400",
      },
      size: {
        xs: "h-7 gap-1 px-2.5 text-xs has-[>svg]:px-2",
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5",
        /* v6.0 — CTA lebih tinggi (44px, sasaran sentuh nyaman di ponsel)
           + huruf 15px: hierarki jelas di atas tombol biasa */
        lg: "h-11 px-7 text-15 has-[>svg]:px-5",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

"use client"

// v3.2 — GERAK MASUK/KELUAR SERASI (satu bahasa gerak seluruh situs):
//   MASUK  : 280ms kurva kemunculan (0.16,1,0.3,1) + zoom halus +
//             naik 8px dari bawah — meluncur tenang lalu mengunci
//   KELUAR : 190ms kurva percepat (0.4,0,1,1) + mengecil + turun
//             4px — gesit memudar, tidak menyentak
// Nilai sama dipakai overlay & alert-dialog (globals.css:
// --dur-in-apple / --dur-out-apple).
import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X as XIcon } from "@/lib/icons"

import { cn } from "@/lib/utils"

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        /* v6.0 — tirai navy + kabut tipis: konten di belakang dialog
           MELEMBUT (bukan sekadar digelapkan) — dialog terasa berada di
           lapisan atas, dan teks di belakangnya tidak bersaing perhatian.
           v7.3.0 — durasi & easing dari token gerak (satu bahasa gerak
           dengan CSS anim-*: --dur-in/out-apple + kurva apple). */
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[3px] data-[state=open]:duration-[var(--dur-in-apple)] data-[state=open]:ease-[var(--ease-out-apple)] data-[state=closed]:duration-[var(--dur-out-apple)] data-[state=closed]:ease-[var(--ease-in-apple)]",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          /* v4.18 — dialog muncul FADE + ZOOM halus (tanpa slide dari bawah).
             v7.3.0 — 280/190ms dari token (dulu 240/170ms — tiga durasi
             berbeda dalam satu komponen kini jadi SATU bahasa gerak). */
          "bg-card data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-2xl border shadow-2xl p-5 sm:p-6 data-[state=open]:duration-[var(--dur-in-apple)] data-[state=open]:ease-[var(--ease-out-apple)] data-[state=closed]:duration-[var(--dur-out-apple)] data-[state=closed]:ease-[var(--ease-in-apple)] sm:max-w-lg",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          /* v6.0 — target sentuh 36×36 (dulu hanya sebesar ikon ±16px,
             terlalu kecil untuk jari), bentuk pil, dan dibacakan "Tutup"
             (dulu "Close" — bahasa Inggris di aplikasi Indonesia).
             Fokus keyboard dari outline global. */
          <DialogPrimitive.Close
            data-slot="dialog-close"
            aria-label="Tutup"
            className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-inset hover:text-slate-900 disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <XIcon />
            <span className="sr-only">Tutup</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      /* v6.0 — ruang kanan supaya judul panjang tidak melintas di bawah
         tombol Tutup */
      className={cn("flex flex-col gap-2 pr-7 text-center sm:text-left", className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      /* v6.0 — judul memakai font display + tinggi baris yang longgar
         (leading-none membuat judul dua baris saling menempel) */
      className={cn("font-display text-lg leading-snug font-bold", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}

import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// v6.0 — tailwind-merge harus diberi tahu ukuran huruf kustom tema
// (text-13, text-15; lihat @theme di globals.css). Tanpa ini keduanya
// dianggap WARNA teks, sehingga pada <Button className="text-15 …">
// kelas warna dari varian tombol (mis. text-white) terbuang — teks
// tombol utama jadi tinta gelap di atas gradien sapphire (2,9:1),
// dan dua kelas ukuran (text-sm text-15) tertinggal bersamaan.
// Uji: node scripts/redesign-v600/uji-cn.mjs
const twMerge = extendTailwindMerge({ extend: { theme: { text: ["13", "15"] } } })

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

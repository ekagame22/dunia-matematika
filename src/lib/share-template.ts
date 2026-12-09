// ============================================================
// DUNIA MATEMATIKA — Template "Teks Bagikan" latihan/ulangan
// Guru bisa mengatur isi pesan bagikan lewat Pengaturan →
// Teks Bagikan. Template memakai PLACEHOLDER {kurung kurawal}
// yang diganti data latihan saat pesan dibuat.
//
// Aturan render:
//   • {placeholder} diganti nilainya
//   • baris yang SEMUA placeholdernya kosong (mis. {kode} saat
//     latihan tanpa kode) dibuang otomatis — termasuk baris yang
//     sisa teksnya hanya label pembuka semacam "Kode Akses:".
//     Baris kosong yang memang sengaja diketik tetap dipertahankan.
//
// Nilai placeholder (v3.0 — "polos & minim"):
//   • {maks} → "2x" / "1x" saja (teks pengantar ditulis guru)
//   • {kode} → kode 4 karakter saja, tanpa teks lain
// ============================================================
export interface ShareVars {
  jenis: string;
  judul: string;
  kelas: string;
  soal: string;
  maks: string;
  kode: string;
  tautan: string;
  waktu: string;
  jadwal: string;
}

/** daftar placeholder + keterangan (dipakai Pengaturan → Teks Bagikan) */
export const SHARE_PLACEHOLDERS: ReadonlyArray<{ token: string; ket: string }> = [
  { token: '{jenis}', ket: 'LATIHAN / ULANGAN' },
  { token: '{judul}', ket: 'judul latihan/ulangan' },
  { token: '{kelas}', ket: 'angka kelas (7/8/9)' },
  { token: '{soal}', ket: 'jumlah soal' },
  { token: '{maks}', ket: 'batas pengerjaan — hanya "2x" / "1x"' },
  { token: '{kode}', ket: 'kode akses 4 karakter saja — tanpa teks lain (baris hilang bila tanpa kode)' },
  { token: '{tautan}', ket: 'tautan latihan' },
  { token: '{waktu}', ket: 'baris batas waktu (hilang bila tanpa timer)' },
  { token: '{jadwal}', ket: 'baris jadwal buka/tutup (hilang bila tanpa jadwal)' },
];

/** template bawaan (v3.1 — pesan WhatsApp siap kirim dari guru):
 *  format *tebal* dan `kode` mengikuti format WhatsApp; baris
 *  "Kode Akses" otomatis HILANG bila latihan/ulangan tanpa kode
 *  (aturan buang baris di renderShareTemplate). */
export const DEFAULT_SHARE_TEMPLATE = `📚 *{jenis} MATEMATIKA — DUNIA MATEMATIKA* 📚

📝 *{judul}* 📝
• Kelas {kelas}
• {soal} Soal
• Maksimal {maks} pengerjaan
• Kode Akses: *{kode}*

🔗 *Link latihan:*
{tautan}

📌 *Cara mengerjakan:*
1. Buka link latihan.
2. Masukkan kode akses di atas.
3. Berdoa sebelum mengerjakan.
4. Kerjakan soal dengan teliti.

Semangat Mengerjakan! 💪
*DUNIA MATEMATIKA — Belajar, Berlatih, Berprestasi!*`;

const PLACEHOLDER_RE = /\{(\w+)\}/g;

/** label pendek yang dianggap "sampah format" bila placeholder di
 *  baris itu kosong semua — mis. "• Kode Akses: *{kode}*" tanpa
 *  kode → sisa teksnya hanya label, baris dibuang. Tanpa ini,
 *  baris kode kosong akan tertinggal sebagai "Kode Akses: **". */
const LABEL_NOISE_RE = /^(kode|akses|kodeakses|kodekelas|password|pin|link|tautan|waktu|jadwal)$/i;

/** batasi panjang template yang disimpan (cukup lapang untuk pesan) */
export const SHARE_TEMPLATE_MAX = 2000;

/** render template → pesan siap kirim */
export function renderShareTemplate(template: string, vars: Partial<ShareVars>): string {
  const sumber = template.length > 0 ? template : DEFAULT_SHARE_TEMPLATE;
  const hasil: string[] = [];
  for (const baris of sumber.split('\n')) {
    let jumlahPlaceholder = 0;
    let jumlahKosong = 0;
    const jadi = baris.replace(PLACEHOLDER_RE, (match, key: string) => {
      const v = (vars as Record<string, string | undefined>)[key];
      if (v === undefined) return match; // token tak dikenal — biarkan apa adanya
      jumlahPlaceholder += 1;
      if (v === '') {
        jumlahKosong += 1;
        return '';
      }
      return v;
    });
    // baris yang SEMUA placeholdernya kosong → buang bila sisanya
    // cuma tanda baca/format (bullet, *, `, :, emoji) atau label
    // pendek semacam "Kode Akses" — mis. "• Kode Akses: *{kode}*"
    // tanpa kode jangan tertinggal sebagai "• Kode Akses: **".
    if (jumlahPlaceholder > 0 && jumlahPlaceholder === jumlahKosong) {
      const sisa = baris.replace(PLACEHOLDER_RE, '');
      const sisaTeks = sisa.replace(/[^\p{L}\p{N}]/gu, '');
      if (sisa.trim() === '' || LABEL_NOISE_RE.test(sisaTeks)) continue;
    }
    hasil.push(jadi);
  }
  return hasil.join('\n');
}

/** data latihan → variabel template (baris bersyarat dibuat di sini).
 *  Catatan v3.0: {maks} diisi MINIM — "2x" / "1x" saja (bukan
 *  "maks 2x pengerjaan") dan {kode} diisi KODE 4 KARAKTER saja —
 *  guru bebas menulis teks pengantarnya sendiri di template. */
export function varsDariInfo(info: {
  kind: 'latihan' | 'ulangan';
  title: string;
  kelas: number;
  count: number;
  accessCode?: string;
  timeLimit?: number | null;
  openAt?: string | null;
  closeAt?: string | null;
  tautan: string;
}): ShareVars {
  const jenis = info.kind === 'ulangan' ? 'ULANGAN' : 'LATIHAN';
  const maks = info.kind === 'ulangan' ? '1x' : '2x';
  const kodeAda = !!info.accessCode && info.accessCode.length === 4;
  const tanggal = (iso: string | null | undefined): string => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const buka = tanggal(info.openAt);
  const tutup = tanggal(info.closeAt);
  let jadwal = '';
  if (buka && tutup) jadwal = `Dibuka ${buka} · ditutup ${tutup}.`;
  else if (buka) jadwal = `Dibuka mulai ${buka}.`;
  else if (tutup) jadwal = `Ditutup ${tutup}.`;
  return {
    jenis,
    judul: info.title,
    kelas: String(info.kelas),
    soal: String(info.count),
    maks,
    kode: kodeAda ? (info.accessCode ?? '') : '',
    tautan: info.tautan,
    waktu:
      typeof info.timeLimit === 'number' && info.timeLimit > 0
        ? `Batas waktu ${info.timeLimit} menit sejak mulai — kerjakan dengan tenang dan teliti.`
        : '',
    jadwal,
  };
}

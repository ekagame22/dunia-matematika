// ============================================================
// DUNIA MATEMATIKA — salin teks ke clipboard dengan fallback
// (bila HTTPS/navigator.clipboard tidak tersedia — mis. dibuka
// via HTTP di jaringan sekolah, pakai textarea + execCommand).
// ============================================================

export async function salinTeks(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

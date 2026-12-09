(() => {
  const t = document.querySelector('main').innerText;
  const m = t.match(/Soal \d+\/\d+\n([\s\S]*?)\n=\s*\?/);
  if (!m) return 'NO_EXPR';
  const nums = m[1].split('\n').filter((s) => s !== '+').map((s) => parseInt(s.replace(/[()]/g, ''), 10));
  const sum = nums.reduce((a, b) => a + b, 0);
  const btns = document.querySelectorAll('button[aria-label^="Jawaban"]');
  for (const b of btns) {
    const v = parseInt(b.getAttribute('aria-label').split(':')[1].trim(), 10);
    if (v === sum) { b.click(); return 'OK sum=' + sum; }
  }
  return 'NOBTN sum=' + sum;
})()

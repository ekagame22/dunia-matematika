// ============================================================
// DUNIA MATEMATIKA — Confetti ringan (canvas, tanpa library)
// ============================================================

const COLORS = ['#059669', '#10b981', '#34d399', '#f59e0b', '#fbbf24', '#f43f5e', '#fb7185', '#0f172a'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vr: number;
  shape: 0 | 1;
}

let canvas: HTMLCanvasElement | null = null;
let ctx2d: CanvasRenderingContext2D | null = null;
let particles: Particle[] = [];
let rafId = 0;

function ensureCanvas(): boolean {
  if (typeof document === 'undefined') return false;
  if (!canvas || !canvas.isConnected) {
    const old = document.getElementById('lift-confetti-canvas');
    if (old) old.remove();
    canvas = document.createElement('canvas');
    canvas.id = 'lift-confetti-canvas';
    canvas.style.cssText =
      'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(canvas);
    ctx2d = canvas.getContext('2d');
  }
  if (canvas && ctx2d) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  return false;
}

function loop(): void {
  if (!ctx2d || !canvas) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  ctx2d.clearRect(0, 0, w, h);
  particles = particles.filter((p) => p.y < h + 40 && p.vy < 6);
  for (const p of particles) {
    p.vy += 0.16;
    p.vx *= 0.992;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    ctx2d.save();
    ctx2d.translate(p.x, p.y);
    ctx2d.rotate(p.rot);
    ctx2d.fillStyle = p.color;
    if (p.shape === 0) {
      ctx2d.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else {
      ctx2d.beginPath();
      ctx2d.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
      ctx2d.fill();
    }
    ctx2d.restore();
  }
  if (particles.length > 0) {
    rafId = requestAnimationFrame(loop);
  } else {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (canvas) canvas.remove();
    canvas = null;
    ctx2d = null;
  }
}

/**
 * Meledakkan confetti. count default 110 — cukup meriah,
 * tetap sangat ringan untuk perangkat HP.
 */
export function fireConfetti(count = 110): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  if (!ensureCanvas()) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0;
    const speed = 9 + Math.random() * 8;
    const angle = (Math.PI / 3) + Math.random() * (Math.PI / 3); // 60°–120° (ke atas)
    particles.push({
      x: fromLeft ? w * (0.05 + Math.random() * 0.18) : w * (0.77 + Math.random() * 0.18),
      y: h * 0.92,
      vx: Math.cos(angle) * speed * (fromLeft ? 1 : -1) * 0.55,
      vy: -Math.sin(angle) * speed,
      size: 6 + Math.random() * 7,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      shape: Math.random() < 0.6 ? 0 : 1,
    });
  }
  if (!rafId) rafId = requestAnimationFrame(loop);
}

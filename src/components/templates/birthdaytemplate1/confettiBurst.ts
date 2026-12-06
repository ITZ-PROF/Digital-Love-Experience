/** Festive colours; matches the --confetti-* tokens in birthdayTemplate1.css, plus gold and white. */
const DEFAULT_COLORS = ['#ff6b6b', '#ffc94d', '#2ec4b6', '#ff8fc7', '#c5a880', '#ffffff'];

const DURATION_MS = 4200;
const GRAVITY = 0.32;
const DRAG = 0.985;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  spin: number;
  wobble: number;
  wobbleSpeed: number;
  round: boolean;
}

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function launch(x: number, y: number, angleDeg: number, spreadDeg: number, count: number, speed: number, colors: string[]) {
  return Array.from({ length: count }, (): Particle => {
    const angle = ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180;
    const velocity = speed * (0.55 + Math.random() * 0.6);
    return {
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: -Math.sin(angle) * velocity,
      size: 6 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.05 + Math.random() * 0.08,
      round: Math.random() < 0.3,
    };
  });
}

/**
 * Fires a one-off confetti burst over the whole screen: two cannons from the bottom corners and
 * a pop from the centre. Draws on a temporary full-screen canvas that removes itself when done.
 * Does nothing with reduced motion or where canvas isn't available. Returns a cancel function.
 */
export function burstConfetti(colors: string[] = DEFAULT_COLORS): () => void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return () => {};
  // jsdom (tests) has no canvas implementation and logs an error for getContext.
  if (/jsdom/i.test(navigator.userAgent)) return () => {};

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return () => {};

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '1100',
  });
  context.scale(ratio, ratio);
  document.body.appendChild(canvas);

  const scale = Math.max(0.7, Math.min(width / 900, 1.4));
  const count = width < 600 ? 70 : 110;
  const particles = [
    ...launch(0, height, 62, 30, count, 22 * scale, colors),
    ...launch(width, height, 118, 30, count, 22 * scale, colors),
    ...launch(width / 2, height * 0.45, 90, 360, Math.round(count * 0.8), 13 * scale, colors),
  ];

  const start = performance.now();
  let frame = 0;
  let stopped = false;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    canvas.remove();
  };

  const draw = (now: number) => {
    const elapsed = now - start;
    if (elapsed > DURATION_MS) {
      stop();
      return;
    }
    // Fade everything out over the last second.
    context.globalAlpha = Math.min(1, (DURATION_MS - elapsed) / 1000);
    context.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      p.vx *= DRAG;
      p.vy = p.vy * DRAG + GRAVITY;
      p.wobble += p.wobbleSpeed;
      p.x += p.vx + Math.sin(p.wobble) * 1.2;
      p.y += p.vy;
      p.rotation += p.spin;
      if (p.y > height + 20) return;

      context.save();
      context.translate(p.x, p.y);
      context.rotate(p.rotation);
      context.fillStyle = p.color;
      if (p.round) {
        context.beginPath();
        context.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
        context.fill();
      } else {
        // Flat ribbons that flip as they tumble.
        context.scale(1, Math.cos(p.wobble));
        context.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      context.restore();
    });

    frame = requestAnimationFrame(draw);
  };

  frame = requestAnimationFrame(draw);
  return stop;
}

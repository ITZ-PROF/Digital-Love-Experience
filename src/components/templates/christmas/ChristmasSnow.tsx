import { CSSProperties } from 'react';
import './christmas.css';

/** Snowflakes for the falling-snow layer: position (%), size (px), fall time and delay (s). */
const SNOWFLAKES = Array.from({ length: 28 }, (_, index) => ({
  left: (index * 37) % 100,
  size: 4 + ((index * 7) % 6),
  duration: 9 + ((index * 5) % 8),
  delay: -((index * 3.1) % 14),
  drift: ((index % 5) - 2) * 14,
}));

/** Gently falling snow over the page; decorative only, and hidden for reduced motion. */
export default function ChristmasSnow() {
  return (
    <div className="christmas-snow" aria-hidden="true">
      {SNOWFLAKES.map((flake, index) => (
        <span
          key={index}
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
            '--snow-drift': `${flake.drift}px`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

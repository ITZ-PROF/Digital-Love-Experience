import { RefObject, useEffect, useState } from 'react';

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * How far an element has travelled through the viewport, 0 to 1: 0 while its top is below the
 * reading line (60% down the screen), 1 once its bottom has passed it. Updated once per frame
 * while scrolling; stays at `fallback` when disabled (reduced motion, no window).
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, enabled: boolean, fallback = 0): number {
  const [progress, setProgress] = useState(fallback);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) {
      setProgress(fallback);
      return undefined;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = element.getBoundingClientRect();
      const line = window.innerHeight * 0.6;
      setProgress(rect.height > 0 ? clamp((line - rect.top) / rect.height) : 0);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ref, enabled, fallback]);

  return progress;
}

/** True once the element has come into view (and from the start without IntersectionObserver). */
export function useSeenOnce(ref: RefObject<HTMLElement | null>): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || seen) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setSeen(true);
        observer.disconnect();
      }
    }, { threshold: 0.4 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, seen]);
  return seen;
}

/** Counts from `from` up to `to` once `start` is true, easing out; jumps straight there when `animate` is false. */
export function useCountUp(from: number, to: number, start: boolean, animate: boolean, durationMs = 1800): number {
  const [value, setValue] = useState(animate ? from : to);

  useEffect(() => {
    if (!animate) {
      setValue(to);
      return undefined;
    }
    if (!start) {
      setValue(from);
      return undefined;
    }
    let frame = 0;
    const began = performance.now();
    const step = (time: number) => {
      const t = Math.min(1, (time - began) / durationMs);
      const eased = 1 - (1 - t) ** 3;
      setValue(Math.round(from + (to - from) * eased));
      if (t < 1) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [from, to, start, animate, durationMs]);

  return value;
}

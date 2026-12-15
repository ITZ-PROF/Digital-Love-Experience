import { RefObject, useEffect } from 'react';

/**
 * Adds `is-visible` to every `[data-reveal]` element as it scrolls into view. Content is only
 * hidden once this runs (via `has-scroll-reveals`), so it stays visible without JavaScript,
 * without IntersectionObserver, or with reduced motion.
 */
export function useScrollReveals(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const targets = Array.from(container.querySelectorAll<HTMLElement>('[data-reveal]'));
    const reducedMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || typeof IntersectionObserver === 'undefined') return undefined;

    container.classList.add('has-scroll-reveals');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
    targets.forEach((target) => observer.observe(target));

    return () => {
      observer.disconnect();
      container.classList.remove('has-scroll-reveals');
    };
  }, [containerRef]);
}

/**
 * Splits the title around the recipient's name ("Happy Birthday, " / "Eleanor" / "!") so the
 * name can be set on its own line. Returns null when the name isn't in the title.
 */
export function splitTitle(title: string, name: string) {
  const at = name ? title.indexOf(name) : -1;
  if (at < 0) return null;
  return { lead: title.slice(0, at).trim(), name, tail: title.slice(at + name.length).trim() };
}

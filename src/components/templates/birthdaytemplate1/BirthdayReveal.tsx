import { ReactNode, useEffect, useRef, useState } from 'react';
import cakeGlobe from '../../../assets/reveal_page/cake-globe.jpg';
import floatCake from '../../../assets/reveal_page/Float_cake.svg';
import { burstConfetti } from './confettiBurst';
import './birthdayReveal.css';

type RevealPhase = 'closed' | 'unwrapping' | 'opened';

/** Total length of the gift-box sequence; keep in sync with birthdayReveal.css. */
export const UNWRAP_DURATION_MS = 2600;
const REDUCED_MOTION_DURATION_MS = 400;
/** When the lid pops off (1.4s in birthdayReveal.css), confetti bursts out of the present. */
const CONFETTI_AT_MS = 1450;

/** Scattered outline cakes from the reveal design: position (%), rotation (deg) and float delay (s). */
const CAKES = [
  { left: 4.7, top: 21, rotate: -38, delay: 0 },
  { left: 25.4, top: 31, rotate: 0, delay: 1.2 },
  { left: 63.9, top: 23, rotate: -38, delay: 0.6 },
  { left: 97, top: 11, rotate: -38, delay: 1.8 },
  { left: 82.9, top: 43, rotate: -53, delay: 0.3 },
  { left: 34.7, top: 63, rotate: -38, delay: 1.5 },
  { left: 4.7, top: 70, rotate: -38, delay: 0.9 },
  { left: 65.2, top: 82, rotate: -38, delay: 2.1 },
  { left: 83.9, top: 77, rotate: 0, delay: 0.4 },
  { left: 97.8, top: 65, rotate: -38, delay: 1.1 },
  { left: 21, top: 95, rotate: 0, delay: 1.7 },
];

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function GiftBox() {
  return (
    <svg className="reveal-gift-box" viewBox="0 0 240 240" aria-hidden="true">
      <g className="reveal-gift-base">
        <rect x="38" y="104" width="164" height="118" fill="#fbf6ef" />
        <rect x="38" y="104" width="164" height="16" fill="#e9dccd" />
        <rect x="108" y="104" width="24" height="118" fill="#c5a880" />
      </g>
      <g className="reveal-gift-lid">
        <rect x="28" y="78" width="184" height="32" fill="#fffaf3" />
        <rect x="106" y="78" width="28" height="32" fill="#c5a880" />
        <path d="M120 78 C 96 40, 58 52, 72 72 C 80 82, 104 80, 120 78 Z" fill="#d8bd93" />
        <path d="M120 78 C 144 40, 182 52, 168 72 C 160 82, 136 80, 120 78 Z" fill="#d8bd93" />
        <circle cx="120" cy="76" r="9" fill="#c5a880" />
      </g>
    </svg>
  );
}

interface BirthdayRevealProps {
  /** Palette/theme classes so the reveal follows the experience's chosen colour. */
  className?: string;
  /** The experience, kept hidden and inert until the present is opened. */
  children: ReactNode;
  /** Runs inside the recipient's tap, so it may start audio (browsers require a gesture). */
  onOpen?: () => void;
}

/** "Make A Wish" screen shown before a shared birthday experience, opened like a gift box. */
export default function BirthdayReveal({ className = '', children, onOpen }: BirthdayRevealProps) {
  const [phase, setPhase] = useState<RevealPhase>('closed');
  const experienceRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useRef(prefersReducedMotion());

  // Keep the page behind the reveal from scrolling until the present is opened.
  useEffect(() => {
    if (phase === 'opened') return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [phase]);

  // The confetti outlives the unwrap phase, so it is only cancelled if the reveal unmounts.
  const stopConfetti = useRef<() => void>(() => {});
  useEffect(() => () => stopConfetti.current(), []);

  useEffect(() => {
    if (phase !== 'unwrapping' || reducedMotion.current) return undefined;
    const timer = window.setTimeout(() => {
      stopConfetti.current = burstConfetti();
    }, CONFETTI_AT_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'unwrapping') return undefined;
    const timer = window.setTimeout(() => {
      setPhase('opened');
      window.scrollTo(0, 0);
      experienceRef.current?.focus({ preventScroll: true });
    }, reducedMotion.current ? REDUCED_MOTION_DURATION_MS : UNWRAP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const motionClass = reducedMotion.current ? 'is-reduced-motion' : '';

  return (
    <div className={`birthday-reveal-root ${className} ${motionClass}`.trim()} data-phase={phase}>
      <div
        ref={experienceRef}
        className="birthday-reveal-experience"
        tabIndex={-1}
        inert={phase === 'closed'}
        aria-hidden={phase === 'closed' ? true : undefined}
      >
        {children}
      </div>

      {phase !== 'opened' && (
        <section className="birthday-reveal" aria-labelledby="birthday-reveal-title">
          <div className="reveal-cakes" aria-hidden="true">
            {CAKES.map((cake) => (
              <img
                key={`${cake.left}-${cake.top}`}
                className="reveal-cake"
                src={floatCake}
                alt=""
                style={{
                  left: `${cake.left}%`,
                  top: `${cake.top}%`,
                  ['--cake-rotate' as string]: `${cake.rotate}deg`,
                  animationDelay: `${cake.delay}s`,
                }}
              />
            ))}
          </div>

          <div className="reveal-content">
            <p className="reveal-eyebrow">A Special Surprise</p>
            <h1 id="birthday-reveal-title" className="reveal-title">
              Make A<br />Wish
            </h1>
            <div className="reveal-globe">
              <img src={cakeGlobe} alt="A birthday cake with glowing candles" />
            </div>
            <button
              type="button"
              className="reveal-open-button"
              onClick={() => {
                setPhase('unwrapping');
                onOpen?.();
              }}
              disabled={phase !== 'closed'}
            >
              Open Your Present
            </button>
            <p className="reveal-hint">Tap to unwrap your digital gift</p>
          </div>

          <div className="reveal-gift" aria-hidden="true">
            <span className="reveal-gift-glow" />
            <GiftBox />
            <span className="reveal-gift-sparkles">
              {Array.from({ length: 8 }, (_, index) => (
                <i key={index} style={{ ['--spark-angle' as string]: `${index * 45}deg` }} />
              ))}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}

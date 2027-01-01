import { ReactNode, useEffect, useRef, useState } from 'react';
import cakeGlobe from '../../../assets/reveal_page/cake-globe.jpg';
import floatCake from '../../../assets/reveal_page/Float_cake.svg';
import christmasScene from '../../../assets/christmas/christmas-hero.svg';
import snowflake from '../../../assets/christmas/snowflake.svg';
import anniversaryScene from '../../../assets/anniversary/anniversary-hero.svg';
import heart from '../../../assets/loaderIcons/heart.svg';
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

/** What the reveal shows for each occasion; anything unlisted gets the birthday version. */
const REVEAL_VARIANTS: Record<string, RevealVariant> = {
  birthday: {
    style: 'gift',
    buttonLabel: 'Open Your Present',
    hint: 'Tap to unwrap your digital gift',
    eyebrow: 'A Special Surprise',
    titleLines: ['Make A', 'Wish'],
    globeImage: cakeGlobe,
    globeAlt: 'A birthday cake with glowing candles',
    floatImage: floatCake,
    floatClass: '',
  },
  christmas: {
    style: 'envelope',
    buttonLabel: 'Open Your Letter',
    hint: 'Tap the seal to open your Christmas letter',
    eyebrow: 'A Christmas Surprise',
    titleLines: ['Merry', 'Christmas'],
    globeImage: christmasScene,
    globeAlt: 'A decorated Christmas tree with presents underneath',
    floatImage: snowflake,
    floatClass: 'is-snowflake',
    cardTitle: 'Merry Christmas',
    seal: '❄',
  },
  anniversary: {
    style: 'envelope',
    buttonLabel: 'Open Your Letter',
    hint: 'Tap the seal to open your anniversary letter',
    eyebrow: 'An Anniversary Surprise',
    titleLines: ['Happy', 'Anniversary'],
    globeImage: anniversaryScene,
    globeAlt: 'Two golden rings linked together under a crescent moon',
    floatImage: heart,
    floatClass: 'is-heart',
    cardTitle: 'Happy Anniversary',
    seal: '♥',
  },
};

interface RevealVariant {
  /** 'gift': a present drops in and pops open. 'envelope': a sealed letter opens and its card slides out. */
  style: 'gift' | 'envelope';
  buttonLabel: string;
  hint: string;
  eyebrow: string;
  titleLines: [string, string];
  globeImage: string;
  globeAlt: string;
  floatImage: string;
  floatClass: string;
  /** Envelope only: written on the card inside, and on the wax seal. */
  cardTitle?: string;
  seal?: string;
}

/** A sealed envelope; the card inside rises out once the seal breaks and the flap opens. */
function RevealEnvelope({ recipientName, image, cardTitle, seal, onOpen, disabled }: {
  recipientName?: string;
  image: string;
  cardTitle: string;
  seal: string;
  onOpen: () => void;
  disabled: boolean;
}) {
  return (
    // The visible button below does the same for keyboard and screen-reader users.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      className="reveal-envelope"
      aria-hidden="true"
      onClick={() => { if (!disabled) onOpen(); }}
    >
      <span className="reveal-envelope-back" />
      <span className="reveal-envelope-card">
        <img src={image} alt="" />
        <span className="reveal-envelope-card-title">{cardTitle}</span>
        {recipientName && <span className="reveal-envelope-card-name">For {recipientName}</span>}
      </span>
      <span className="reveal-envelope-front" />
      <span className="reveal-envelope-flap" />
      <span className="reveal-envelope-seal">{seal}</span>
    </div>
  );
}

interface BirthdayRevealProps {
  /** The experience's occasion, which picks the reveal's wording and artwork. */
  occasion?: string | null;
  /** Written on the card inside the envelope (Christmas, anniversary). */
  recipientName?: string;
  /** Palette/theme classes so the reveal follows the experience's chosen colour. */
  className?: string;
  /** The experience, kept hidden and inert until the present is opened. */
  children: ReactNode;
  /** Runs inside the recipient's tap, so it may start audio (browsers require a gesture). */
  onOpen?: () => void;
}

/**
 * Screen shown before a shared experience: "Make A Wish" opened like a gift box for birthdays,
 * or "Merry Christmas" and "Happy Anniversary" opened like a sealed letter.
 */
export default function BirthdayReveal({ className = '', children, onOpen, occasion, recipientName }: BirthdayRevealProps) {
  const occasionKey = (occasion ?? '').toLowerCase();
  const variant = Object.hasOwn(REVEAL_VARIANTS, occasionKey) ? REVEAL_VARIANTS[occasionKey] : REVEAL_VARIANTS.birthday;
  const isEnvelope = variant.style === 'envelope';
  const [phase, setPhase] = useState<RevealPhase>('closed');
  const open = () => {
    setPhase('unwrapping');
    onOpen?.();
  };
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

  // Confetti bursts out of the gift box; a letter opens quietly.
  useEffect(() => {
    if (phase !== 'unwrapping' || reducedMotion.current || isEnvelope) return undefined;
    const timer = window.setTimeout(() => {
      stopConfetti.current = burstConfetti();
    }, CONFETTI_AT_MS);
    return () => window.clearTimeout(timer);
  }, [phase, isEnvelope]);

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
                className={`reveal-cake ${variant.floatClass}`.trim()}
                src={variant.floatImage}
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

          <div className={`reveal-content ${isEnvelope ? 'is-envelope' : ''}`.trim()}>
            <p className="reveal-eyebrow">{variant.eyebrow}</p>
            <h1 id="birthday-reveal-title" className="reveal-title">
              {variant.titleLines[0]}{isEnvelope ? ' ' : <br />}{variant.titleLines[1]}
            </h1>
            {isEnvelope ? (
              <RevealEnvelope
                recipientName={recipientName}
                image={variant.globeImage}
                cardTitle={variant.cardTitle ?? variant.titleLines.join(' ')}
                seal={variant.seal ?? '♥'}
                onOpen={open}
                disabled={phase !== 'closed'}
              />
            ) : (
              <div className="reveal-globe">
                <img src={variant.globeImage} alt={variant.globeAlt} />
              </div>
            )}
            <button
              type="button"
              className="reveal-open-button"
              onClick={open}
              disabled={phase !== 'closed'}
            >
              {variant.buttonLabel}
            </button>
            <p className="reveal-hint">{variant.hint}</p>
          </div>

          {!isEnvelope && (
            <div className="reveal-gift" aria-hidden="true">
              <span className="reveal-gift-glow" />
              <GiftBox />
              <span className="reveal-gift-sparkles">
                {Array.from({ length: 8 }, (_, index) => (
                  <i key={index} style={{ ['--spark-angle' as string]: `${index * 45}deg` }} />
                ))}
              </span>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

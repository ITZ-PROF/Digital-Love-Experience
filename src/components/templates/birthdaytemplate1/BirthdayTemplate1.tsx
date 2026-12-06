import { CSSProperties, Fragment, ReactNode, RefObject, useEffect, useRef } from 'react';
import './birthdayTemplate1.css';
import MomentsGallery, { GalleryImage } from './MomentsGallery';
import confettiArt from '../../../assets/confetti.png';
import templateImage from '../../../assets/templateimage.svg';
import { useNavigate } from 'react-router-dom';

/**
 * Adds `is-visible` to every `[data-reveal]` element as it scrolls into view. Content is only
 * hidden once this runs (via `has-scroll-reveals`), so it stays visible without JavaScript,
 * without IntersectionObserver, or with reduced motion.
 */
function useScrollReveals(containerRef: RefObject<HTMLElement | null>) {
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

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

/**
 * Splits the title around the recipient's name ("Happy Birthday, " / "Eleanor" / "!") so the
 * name can be set large on its own line. Returns null when the name isn't in the title.
 */
function splitTitle(title: string, name: string) {
  const at = name ? title.indexOf(name) : -1;
  if (at < 0) return null;
  return { lead: title.slice(0, at).trim(), name, tail: title.slice(at + name.length).trim() };
}

/** Confetti pieces scattered over the hero: position (%), colour slot, shape, size and drift delay. */
const HERO_CONFETTI = [
  { left: 6, top: 14, color: 1, shape: 'strip', delay: 0 },
  { left: 18, top: 6, color: 2, shape: 'dot', delay: 1.1 },
  { left: 34, top: 18, color: 3, shape: 'square', delay: 0.4 },
  { left: 47, top: 8, color: 4, shape: 'strip', delay: 1.6 },
  { left: 52, top: 42, color: 1, shape: 'dot', delay: 0.8 },
  { left: 28, top: 88, color: 2, shape: 'strip', delay: 2.1 },
  { left: 12, top: 62, color: 4, shape: 'square', delay: 1.3 },
  { left: 56, top: 80, color: 3, shape: 'strip', delay: 0.2 },
  { left: 92, top: 10, color: 2, shape: 'square', delay: 0.9 },
  { left: 96, top: 52, color: 1, shape: 'strip', delay: 1.9 },
  { left: 88, top: 90, color: 4, shape: 'dot', delay: 0.5 },
  { left: 3, top: 36, color: 3, shape: 'dot', delay: 1.4 },
];

export interface BirthdayTemplateData {
  recipientName: string;
  senderName: string;
  occasionLabel: string;
  title: string;
  heroImageUrl: string;
  heroImageAlt: string;
  letterDate: string;
  letterDateIso: string;
  letterGreeting: string;
  letterParagraphs: string[];
  letterSignoff: string;
  /** Extra "Our moments" photos shown after the letter; empty hides the section. */
  galleryImages: GalleryImage[];
  quoteText: string;
  quoteAuthor: string;
  closingKicker: string;
  closingTitle: string;
  buttonLabel: string;
  copyright: string[];
}

export interface BirthdayTemplateProps {
  className?: string;
  heroImageUrl?: string;
  onCreateExperience?: () => void;
  onBack?: () => void;
  data?: Partial<BirthdayTemplateData>;
  showCreateCta?: boolean;
  /** Hidden on shared links: a recipient has nowhere to go "back" to. */
  showBackButton?: boolean;
  /** Extra section placed after the quote, e.g. the recipient's reply on a shared link. */
  afterQuote?: ReactNode;
}

const SAMPLE_DATA: BirthdayTemplateData = {
  recipientName: 'Eleanor',
  senderName: 'Thomas',
  occasionLabel: 'CELEBRATING THIRTY YEARS',
  title: 'Happy Birthday, Eleanor!',
  heroImageUrl: templateImage,
  heroImageAlt: 'Colorful illustration of a birthday cake and gifts',
  letterDate: 'March 20th, 2026',
  letterDateIso: '2026-03-20',
  letterGreeting: 'My Dearest Eleanor,',
  letterParagraphs: [
    'On this special day, I want you to know how much you mean to everyone around you. Your smile lights up every room, and your kindness touches every heart. Wishing you all the joy, love, and happiness you deserve today and always.',
    'Watching you grow, achieve your dreams, and navigate the world with such grace has been the greatest privilege of my life. You inspire me to be better every single day.',
  ],
  letterSignoff: 'With all my love and admiration,',
  galleryImages: [],
  quoteText: 'The more you praise and celebrate your life, the more there is in life to celebrate.',
  quoteAuthor: 'Oprah Winfrey',
  closingKicker: 'Want to surprise someone special?',
  closingTitle: 'Create a custom digital memory book and celebration space for the people you love.',
  buttonLabel: 'Create Experience',
  copyright: [
    'Made with love for Eleanor’s 30th Birthday.',
    '© 2026 Celebration Space. All rights reserved.',
  ],
};
function BirthdayTemplate1({
  className = '',
  heroImageUrl,
  onCreateExperience,
  onBack,
  data,
  showCreateCta = true,
  showBackButton = true,
  afterQuote,
}: BirthdayTemplateProps) {
  const content: BirthdayTemplateData = {
    ...SAMPLE_DATA,
    ...data,
    heroImageUrl: heroImageUrl ?? data?.heroImageUrl ?? SAMPLE_DATA.heroImageUrl,
  };
  const {
    recipientName,
    senderName,
    occasionLabel,
    title,
    heroImageAlt,
    letterDate,
    letterDateIso,
    letterGreeting,
    letterParagraphs,
    letterSignoff,
    galleryImages,
    quoteText,
    quoteAuthor,
    closingKicker,
    closingTitle,
    buttonLabel,
    copyright,
  } = content;
  const senderInitial = senderName.charAt(0);
  const titleParts = splitTitle(title, recipientName);
  const titleWords = (titleParts ? titleParts.lead : title).split(/\s+/).filter(Boolean);
  const isUploadedPhoto = content.heroImageUrl !== templateImage;

  const navigate = useNavigate();
  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);

  return (
    <main ref={containerRef} className={`birthday-template-container ${className}`.trim()}>
      <section className="hero-section" id="top" aria-labelledby="birthday-title">
        {showBackButton && (
          <button
            className="hero-back-button"
            type="button"
            onClick={() => {
              if (onBack) {
                onBack();
                return;
              }
              navigate('/');
            }}
          >
            <span aria-hidden="true">←</span> Back
          </button>
        )}
        <img className="hero-template-art" src={confettiArt} alt="" aria-hidden="true" />
        <div className="hero-confetti" aria-hidden="true">
          {HERO_CONFETTI.map((piece) => (
            <i
              key={`${piece.left}-${piece.top}`}
              className={`hero-confetti-piece is-${piece.shape} is-color-${piece.color}`}
              style={{
                left: `${piece.left}%`,
                top: `${piece.top}%`,
                ['--delay' as string]: `${piece.delay}s`,
              }}
            />
          ))}
        </div>

        <div className="hero-copy">
          <p className="hero-eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            {occasionLabel}
          </p>
          <h1 id="birthday-title" className={titleParts ? 'has-name' : undefined}>
            <span className="hero-title-lead">
              {titleWords.map((word, index) => (
                <Fragment key={`${word}-${index}`}>
                  <span className="hero-title-word" style={indexStyle(index)}>{word}</span>
                  {index < titleWords.length - 1 ? ' ' : null}
                </Fragment>
              ))}
            </span>
            {titleParts && (
              <>
                {' '}
                <span className="hero-title-name" style={indexStyle(titleWords.length)}>
                  {`${titleParts.name}${titleParts.tail}`}
                </span>
              </>
            )}
          </h1>
          {titleParts && <span className="hero-title-underline" aria-hidden="true" />}
          <p className="hero-byline">
            <span className="byline-initial" aria-hidden="true">{senderInitial}</span>
            <span>
              With all my love, <strong>{senderName}</strong>
            </span>
          </p>
          <a className="scroll-prompt" href="#birthday-letter">
            Scroll down to read your message <span aria-hidden="true">∨</span>
          </a>
        </div>

        {/* The sample artwork already has its frame and shadow drawn in; uploaded photos get the same frame from CSS. */}
        <div className={`hero-image-frame ${isUploadedPhoto ? 'is-photo' : ''}`.trim()}>
          <img className="hero-image" src={content.heroImageUrl} alt={heroImageAlt} />
        </div>
      </section>

      <section className="letter-section" id="birthday-letter" aria-label={`A birthday letter for ${recipientName}`}>
        <article className="letter-card" data-reveal>
          <span className="letter-seal" aria-hidden="true">{senderInitial}</span>
          <header className="letter-meta">
            <span className="letter-greeting">{letterGreeting}</span>
            <time dateTime={letterDateIso}>{letterDate}</time>
          </header>
          <div className="letter-content">
            {letterParagraphs.map((paragraph, index) => (
              <p key={paragraph} className="letter-paragraph" style={indexStyle(index)}>{paragraph}</p>
            ))}
            <p className="letter-signoff" style={indexStyle(letterParagraphs.length)}>
              {letterSignoff}
              <strong>{senderName}</strong>
            </p>
          </div>
        </article>
      </section>

      <MomentsGallery images={galleryImages} />

      {quoteText && (
        <section className="quote-section" aria-labelledby="birthday-quote" data-reveal>
          <span className="quote-index" aria-hidden="true" />
          <blockquote id="birthday-quote">
            <p>&quot;{quoteText}&quot;</p>
            {quoteAuthor && (
              <footer className="quote-attribution">
                <span aria-hidden="true" />
                <cite>{quoteAuthor}</cite>
                <span aria-hidden="true" />
              </footer>
            )}
          </blockquote>
        </section>
      )}

      {afterQuote}

      {showCreateCta && (
        <section className="birthday-footer" data-reveal>
          <p className="footer-kicker">{closingKicker}</p>
          <h2>{closingTitle}</h2>
          <button className="btn-primary" type="button" onClick={() => {
            if (onCreateExperience) {
              onCreateExperience();
            } else {
              navigate('/form');
            }}}>
            {buttonLabel}
          </button>
        </section>
      )}

      <footer className="birthday-copyright">
        {copyright.map((line) => (
          <p key={line} className="footer-copyright">
            {line}
          </p>
        ))}
      </footer>
    </main>
  );
}



export default BirthdayTemplate1;
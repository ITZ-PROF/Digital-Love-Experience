import { CSSProperties, useId, useRef, useState } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './christmasEve.css';
import { BirthdayTemplateProps, resolveTemplateContent } from '../birthdaytemplate1/BirthdayTemplate1';
import type { GalleryImage } from '../birthdaytemplate1/MomentsGallery';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';
import ChristmasSnow from './ChristmasSnow';
import { CHRISTMAS_SAMPLE_DATA, CHRISTMAS_SAMPLE_HERO, withoutUndefined } from './christmasSample';

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

/** Height of the fairy-light wire in px; the SVG's viewBox uses the same units so bulbs sit on it. */
const WIRE_HEIGHT = 64;
/** The wire hangs in three swags across the top of the page. */
const SWAGS = 3;
const wireY = (x: number) => 8 + 34 * Math.sin(Math.PI * ((x * SWAGS) / 100 % 1));
const WIRE_POINTS = Array.from({ length: 101 }, (_, x) => `${x},${wireY(x).toFixed(2)}`).join(' ');
const LIGHTS = Array.from({ length: 17 }, (_, index) => {
  const x = 2 + index * 6;
  return { x, y: wireY(x), color: index % 4, delay: ((index * 0.53) % 2.4).toFixed(2) };
});

/** Stars over the night sky: position (%), size (px) and twinkle delay (s). */
const STARS = Array.from({ length: 22 }, (_, index) => ({
  left: (index * 41 + 7) % 100,
  top: 14 + ((index * 23) % 58),
  size: 1 + (index % 3),
  delay: ((index * 0.7) % 4).toFixed(1),
}));

/** "9 sleeps until Christmas" from 1 to 24 December, a greeting on the day, and nothing otherwise. */
export function christmasCountdown(now: Date = new Date()): string | null {
  if (now.getMonth() !== 11 || now.getDate() > 25) return null;
  const sleeps = 25 - now.getDate();
  if (sleeps === 0) return 'It’s Christmas Day!';
  return `${sleeps} ${sleeps === 1 ? 'more sleep' : 'sleeps'} until Christmas`;
}

/** Photos wrapped as presents under the tree; each one is unwrapped with a tap. */
function ChristmasPresents({ images }: { images: GalleryImage[] }) {
  const headingId = useId();
  const [opened, setOpened] = useState<ReadonlySet<number>>(() => new Set());
  if (images.length === 0) return null;

  const unwrap = (index: number) => setOpened((current) => new Set(current).add(index));
  const unwrapAll = () => setOpened(new Set(images.map((_, index) => index)));
  const allOpen = opened.size === images.length;

  return (
    <section className="xmas-presents" aria-labelledby={headingId} data-reveal>
      <p className="xmas-kicker">Under the tree</p>
      <h2 id={headingId} className="xmas-section-title">
        {images.length === 1 ? 'A present for you' : `${images.length} presents for you`}
      </h2>
      <p className="xmas-presents-hint" aria-live="polite">
        {allOpen ? 'All unwrapped. Merry Christmas!' : 'Tap a present to unwrap it.'}
      </p>

      <ul className="xmas-presents-grid">
        {images.map((image, index) => {
          const isOpen = opened.has(index);
          return (
            <li
              key={`${image.url}-${index}`}
              className={`xmas-present is-paper-${index % 3} ${isOpen ? 'is-open' : ''}`.trim()}
              style={indexStyle(index)}
            >
              <figure className="xmas-present-photo" aria-hidden={!isOpen}>
                <img src={image.url} alt={image.alt} loading="lazy" />
              </figure>
              <button
                type="button"
                className="xmas-present-box"
                onClick={() => unwrap(index)}
                disabled={isOpen}
                aria-hidden={isOpen}
                tabIndex={isOpen ? -1 : undefined}
                aria-label={`Unwrap present ${index + 1} of ${images.length}`}
              >
                <span className="xmas-present-lid" />
                <span className="xmas-present-bow" />
              </button>
            </li>
          );
        })}
      </ul>

      {images.length > 1 && !allOpen && (
        <button type="button" className="xmas-unwrap-all" onClick={unwrapAll}>
          Unwrap them all
        </button>
      )}
    </section>
  );
}

/**
 * "Christmas Eve": a night scene built for Christmas. Fairy lights strung across the top, the
 * photo hung on the tree as a bauble, a postcard letter from the North Pole, photos wrapped as
 * presents to unwrap and falling snow throughout.
 */
export default function ChristmasEve({
  className = '',
  heroImageUrl,
  onCreateExperience,
  onBack,
  data,
  showCreateCta = true,
  showBackButton = true,
  afterQuote,
}: BirthdayTemplateProps) {
  const content = resolveTemplateContent({
    data: { ...CHRISTMAS_SAMPLE_DATA, ...withoutUndefined(data) },
    heroImageUrl,
  });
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
  } = content;
  const titleParts = splitTitle(title, recipientName);
  const isUploadedPhoto = content.heroImageUrl !== CHRISTMAS_SAMPLE_HERO;
  const countdown = christmasCountdown();

  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);

  return (
    <div className="christmas-template">
      <main ref={containerRef} className={`birthday-template-container xmas-eve ${className}`.trim()}>
        <section className="xmas-hero" id="top" aria-labelledby="birthday-title">
          <div className="xmas-sky" aria-hidden="true">
            {STARS.map((star, index) => (
              <i
                key={index}
                className="xmas-star"
                style={{
                  left: `${star.left}%`,
                  top: `${star.top}%`,
                  width: star.size,
                  height: star.size,
                  animationDelay: `${star.delay}s`,
                }}
              />
            ))}
          </div>

          <div className="xmas-lights" aria-hidden="true">
            <svg viewBox={`0 0 100 ${WIRE_HEIGHT}`} preserveAspectRatio="none" height={WIRE_HEIGHT}>
              <polyline points={WIRE_POINTS} vectorEffect="non-scaling-stroke" />
            </svg>
            {LIGHTS.map((light) => (
              <i
                key={light.x}
                className={`xmas-bulb is-color-${light.color}`}
                style={{ left: `${light.x}%`, top: light.y, animationDelay: `${light.delay}s` }}
              />
            ))}
          </div>

          {showBackButton && <TemplateBackButton onBack={onBack} />}

          <div className="xmas-hero-copy">
            <p className="xmas-eyebrow">
              <span aria-hidden="true">✦</span>
              {occasionLabel}
              <span aria-hidden="true">✦</span>
            </p>
            <h1 id="birthday-title" className="xmas-title">
              {titleParts ? (
                <>
                  <span className="xmas-title-lead">{titleParts.lead}</span>{' '}
                  <span className="xmas-title-name">{`${titleParts.name}${titleParts.tail}`}</span>
                </>
              ) : (
                <span className="xmas-title-lead">{title}</span>
              )}
            </h1>
            <p className="xmas-byline">
              With love from <strong>{senderName}</strong>
            </p>
            {countdown && <p className="xmas-countdown">{countdown}</p>}
            <a className="xmas-scroll" href="#birthday-letter">
              Open your Christmas letter <span aria-hidden="true">↓</span>
            </a>
          </div>

          <div className="xmas-ornament-wrap">
            <span className="xmas-ornament-string" aria-hidden="true" />
            <span className="xmas-ornament-cap" aria-hidden="true" />
            <figure className={`xmas-ornament ${isUploadedPhoto ? 'is-photo' : ''}`.trim()}>
              <img src={content.heroImageUrl} alt={heroImageAlt} />
            </figure>
          </div>

          <svg className="xmas-hills" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
            <path className="xmas-hill-back" d="M0 92 C 220 30 420 40 640 82 S 1080 26 1440 70 V160 H0 Z" />
            <g className="xmas-pines">
              <path d="M120 70 l18 34 h-10 l14 26 h-44 l14 -26 h-10 z" />
              <path d="M176 84 l13 26 h-8 l11 20 h-32 l11 -20 h-8 z" />
              <path d="M1240 52 l20 38 h-11 l15 30 h-48 l15 -30 h-11 z" />
              <path d="M1300 70 l14 28 h-8 l11 22 h-34 l11 -22 h-8 z" />
            </g>
            <path className="xmas-hill-front" d="M0 128 C 260 96 520 100 760 122 S 1180 92 1440 116 V160 H0 Z" />
          </svg>
        </section>

        <section className="xmas-letter-section" id="birthday-letter" aria-label={`A letter for ${recipientName}`}>
          <article className="xmas-postcard" data-reveal>
            <div className="xmas-postcard-message">
              <p className="xmas-greeting">{letterGreeting}</p>
              {letterParagraphs.map((paragraph, index) => (
                <p key={paragraph} className="xmas-paragraph" style={indexStyle(index)}>{paragraph}</p>
              ))}
              <p className="xmas-signoff" style={indexStyle(letterParagraphs.length)}>
                {letterSignoff}
                <strong>{senderName}</strong>
              </p>
            </div>

            <aside className="xmas-postcard-address">
              <div className="xmas-stamp" aria-hidden="true">
                <img src={content.heroImageUrl} alt="" />
                <span>North Pole Post</span>
              </div>
              <p className="xmas-postmark" aria-hidden="true">
                <span>North Pole</span>
                <span>✶ Dec 25 ✶</span>
              </p>
              <dl className="xmas-address">
                <dt>To</dt>
                <dd>{recipientName}</dd>
                <dt>From</dt>
                <dd>{senderName}</dd>
                <dt>Sent</dt>
                <dd><time dateTime={letterDateIso}>{letterDate}</time></dd>
              </dl>
            </aside>
          </article>
        </section>

        <ChristmasPresents images={galleryImages} />

        <TemplateTail
          content={content}
          showGallery={false}
          afterQuote={afterQuote}
          showCreateCta={showCreateCta}
          onCreateExperience={onCreateExperience}
        />
      </main>
      <ChristmasSnow />
    </div>
  );
}

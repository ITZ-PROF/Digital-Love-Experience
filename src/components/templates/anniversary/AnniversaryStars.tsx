import { CSSProperties, useId, useRef, useState } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './anniversary.css';
import './anniversaryStars.css';
import { BirthdayTemplateProps, resolveTemplateContent } from '../birthdaytemplate1/BirthdayTemplate1';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';
import { ANNIVERSARY_SAMPLE_DATA, withoutUndefined } from './anniversarySample';
import { formatTogetherDate, getTogetherSpan, milestoneFromLabel, parseTogetherSince, plural } from './togetherTime';

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

/** How many stars make the heart; photos take the first places, plain stars fill the rest. */
const HEART_STARS = 8;

/** The constellation's drawing area: x 0–100, y 0–90 (the sky keeps this aspect ratio). */
const SKY_WIDTH = 100;
const SKY_HEIGHT = 90;

/** Star k of n on a heart curve, starting at the dip between the two lobes and going round. */
function heartPoint(index: number, count: number) {
  const t = (2 * Math.PI * index) / count;
  const x = 16 * Math.sin(t) ** 3;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return { x: 50 + x * 2.6, y: 40 - y * 2.5 };
}

const HEART = Array.from({ length: HEART_STARS }, (_, index) => heartPoint(index, HEART_STARS));
const HEART_OUTLINE = Array.from({ length: 121 }, (_, index) => heartPoint(index, 120))
  .map((point) => `${point.x.toFixed(2)},${point.y.toFixed(2)}`)
  .join(' ');

/** The background sky: position (%), size (px) and twinkle delay (s) of each faint star. */
const FAINT_STARS = Array.from({ length: 46 }, (_, index) => ({
  left: (index * 37 + 11) % 100,
  top: (index * 53 + 7) % 100,
  size: 1 + (index % 3),
  delay: ((index * 0.61) % 5).toFixed(2),
}));

/**
 * "Written in Our Stars": a night sky where each photo is a star. The recipient joins them one
 * by one; each opens its memory as a polaroid, and the finished constellation is a heart that
 * lights up and opens the letter. The photo hangs in the sky as the moon.
 */
export default function AnniversaryStars({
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
    data: { ...ANNIVERSARY_SAMPLE_DATA, ...withoutUndefined(data) },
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
  const since = parseTogetherSince(content.togetherSince);
  const span = since ? getTogetherSpan(since) : null;
  const milestone = milestoneFromLabel(occasionLabel);
  const memories = galleryImages.slice(0, HEART_STARS);

  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);
  const skyHeadingId = useId();

  /** Stars 0 … joined-1 are joined, in order; the next one glows. */
  const [joined, setJoined] = useState(0);
  /** The memory whose polaroid is showing. */
  const [shown, setShown] = useState<number | null>(null);
  const isComplete = joined >= HEART_STARS;

  const join = (index: number) => {
    if (index === joined) setJoined(index + 1);
    setShown(index < memories.length ? index : null);
  };
  const joinAll = () => {
    setJoined(HEART_STARS);
    setShown(null);
  };

  // One segment per pair of joined stars (and the closing one), so only the newest is drawn in.
  const segments = HEART.slice(1, Math.min(joined, HEART_STARS))
    .map((to, index) => ({ from: HEART[index], to }))
    .concat(isComplete ? [{ from: HEART[HEART_STARS - 1], to: HEART[0] }] : []);

  const progress = isComplete
    ? `All ${HEART_STARS} stars joined. Your letter is open.`
    : joined === 0
      ? 'Tap the glowing star to begin.'
      : `${joined} of ${HEART_STARS} stars joined. Tap the next glowing star.`;
  const shownMemory = shown === null ? null : memories[shown];

  return (
    <div className="anniversary-template">
      <main ref={containerRef} className={`birthday-template-container st-stars ${className}`.trim()}>
        <section className="st-hero" id="top" aria-labelledby="birthday-title">
          <div className="st-night" aria-hidden="true">
            {FAINT_STARS.map((star, index) => (
              <i
                key={index}
                className="st-faint"
                style={{
                  left: `${star.left}%`,
                  top: `${star.top}%`,
                  width: star.size,
                  height: star.size,
                  animationDelay: `${star.delay}s`,
                }}
              />
            ))}
            <span className="st-shooting" />
          </div>

          {showBackButton && <TemplateBackButton onBack={onBack} />}

          <div className="st-hero-copy">
            <p className="st-eyebrow">{occasionLabel}</p>
            <h1 id="birthday-title" className="st-title">
              {titleParts ? (
                <>
                  <span className="st-title-lead">{titleParts.lead}</span>{' '}
                  <span className="st-title-name">{`${titleParts.name}${titleParts.tail}`}</span>
                </>
              ) : (
                <span className="st-title-lead">{title}</span>
              )}
            </h1>
            <p className="st-byline">
              With all my love, <strong>{senderName}</strong>
            </p>
            {since && span && (
              <p className="st-sky-date">
                Under the sky of <time dateTime={content.togetherSince}>{formatTogetherDate(since)}</time>
                {span.totalDays > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{plural(span.totalDays, 'night')} ago</span>
                  </>
                )}
              </p>
            )}
            <a className="st-scroll" href="#st-sky">
              Join our stars <span aria-hidden="true">↓</span>
            </a>
          </div>

          <figure className="st-moon">
            <img src={content.heroImageUrl} alt={heroImageAlt} />
          </figure>
        </section>

        <section className={`st-sky ${isComplete ? 'is-complete' : ''}`.trim()} id="st-sky" aria-labelledby={skyHeadingId}>
          <header className="st-sky-head" data-reveal>
            <p className="st-kicker">Written in our stars</p>
            <h2 id={skyHeadingId} className="st-section-title">
              {isComplete ? 'Our constellation' : 'Join the stars to open your letter'}
            </h2>
            <p className="st-hint" aria-live="polite">{progress}</p>
          </header>

          <div className="st-constellation" data-reveal>
            <svg className="st-lines" viewBox={`0 0 ${SKY_WIDTH} ${SKY_HEIGHT}`} aria-hidden="true">
              <polygon className="st-heart-fill" points={HEART_OUTLINE} />
              <polyline className="st-heart-guide" points={HEART_OUTLINE} />
              {segments.map(({ from, to }, index) => (
                <line
                  key={index}
                  className="st-line"
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  pathLength={1}
                />
              ))}
            </svg>

            <ol className="st-stars">
              {HEART.map((point, index) => {
                const hasMemory = index < memories.length;
                const isJoined = index < joined;
                const isNext = index === joined;
                const state = isJoined ? 'is-joined' : isNext ? 'is-next' : 'is-waiting';
                return (
                  <li
                    key={index}
                    className="st-star-place"
                    style={{ left: `${point.x}%`, top: `${(point.y / SKY_HEIGHT) * 100}%`, ...indexStyle(index) } as CSSProperties}
                  >
                    <button
                      type="button"
                      className={`st-star ${state} ${hasMemory ? 'has-memory' : ''} ${shown === index ? 'is-shown' : ''}`.trim()}
                      onClick={() => join(index)}
                      // Stars further on wait their turn. Joined ones stay enabled, so focus never
                      // falls off a star the moment it is joined; those with a memory reopen it.
                      disabled={!isNext && !isJoined}
                      aria-label={`Star ${index + 1} of ${HEART_STARS}${hasMemory ? ', a memory' : ''}${isJoined ? ', joined' : ''}`}
                    >
                      <span className="st-star-core" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Not a live region: the hint above announces each join, and the star's label says it holds a memory. */}
          <div className="st-memory">
            {shownMemory && shown !== null ? (
              <figure key={shown} className="st-polaroid">
                <img src={shownMemory.url} alt={shownMemory.alt} />
                <figcaption>Memory {shown + 1} of {memories.length}</figcaption>
              </figure>
            ) : (
              isComplete && <p className="st-complete-note">Of all the stars in the sky, I found you.</p>
            )}
          </div>

          {!isComplete && (
            <div className="st-actions">
              <button type="button" className="st-join-all" onClick={joinAll}>
                Join them all
              </button>
              <a className="st-skip" href="#birthday-letter" onClick={joinAll}>
                Skip to the letter
              </a>
            </div>
          )}
        </section>

        <section
          className={`st-letter-section ${isComplete ? 'is-open' : 'is-sealed'}`}
          id="birthday-letter"
          aria-label={`A letter for ${recipientName}`}
        >
          <article className="st-letter" data-reveal>
            {!isComplete && (
              <p className="st-seal-note" aria-hidden="true">
                <span>✦</span> Join the stars to open this letter
              </p>
            )}
            <div className="st-letter-body">
              <header className="st-letter-head">
                <span className="st-letter-star" aria-hidden="true">✦</span>
                <time dateTime={letterDateIso}>{letterDate}</time>
              </header>
              <p className="st-greeting">{letterGreeting}</p>
              {letterParagraphs.map((paragraph, index) => (
                <p key={paragraph} className="st-paragraph" style={indexStyle(index)}>{paragraph}</p>
              ))}
              <p className="st-signoff" style={indexStyle(letterParagraphs.length)}>
                {letterSignoff}
                <strong>{senderName}</strong>
              </p>
              {(span || milestone) && (
                <p className="st-nights">
                  {span
                    ? span.totalDays > 0 ? `Together for ${plural(span.totalDays, 'night')}, and counting.` : 'Together from tonight, and for every night after.'
                    : `${milestone}, and counting.`}
                </p>
              )}
            </div>
          </article>
        </section>

        <TemplateTail
          content={content}
          showGallery={false}
          afterQuote={afterQuote}
          showCreateCta={showCreateCta}
          onCreateExperience={onCreateExperience}
        />
      </main>
    </div>
  );
}

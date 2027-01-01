import { CSSProperties, useId, useRef } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './anniversary.css';
import './anniversaryTwoLines.css';
import { BirthdayTemplateProps, resolveTemplateContent } from '../birthdaytemplate1/BirthdayTemplate1';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';
import { ANNIVERSARY_SAMPLE_DATA, withoutUndefined } from './anniversarySample';
import { formatTogetherDate, getTogetherSpan, milestoneFromLabel, parseTogetherSince, plural, prefersReducedMotion } from './togetherTime';
import { useScrollProgress } from './anniversaryMotion';

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

/** Each row of the path is this many units tall in the line drawing; the lines cross at its middle. */
const ROW = 100;
/** How far each line swings from the centre once they are braided (of 100 across). */
const SWING = 30;

/**
 * The two lines down the path, as polyline points in a 100-wide drawing: they come in from the
 * hero a little apart, cross in the middle of the first row, then braid, crossing again in the
 * middle of every row, and meet at the bottom where the letter is.
 */
function braidPoints(rows: number) {
  const end = rows * ROW;
  const you: string[] = [];
  const me: string[] = [];
  for (let y = 0; y <= end; y += 2) {
    const swing = y < ROW
      ? 10 + (SWING - 10) * (y / ROW)
      : y > end - ROW / 2
        ? SWING * ((end - y) / (ROW / 2))
        : SWING;
    const x = 50 + swing * Math.sin((Math.PI * (y - ROW / 2)) / ROW);
    you.push(`${x.toFixed(2)},${y}`);
    me.push(`${(100 - x).toFixed(2)},${y}`);
  }
  return { you: you.join(' '), me: me.join(' '), height: end };
}

/**
 * "Two Lines": your story as two hand-drawn lines, one for each of you. They start in opposite
 * corners, cross on the day you met and then braid together down the page as it is scrolled,
 * past each photo, until they tie into a knot around the letter.
 */
export default function AnniversaryTwoLines({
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
  const reducedMotion = useRef(prefersReducedMotion()).current;

  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);
  const pathHeadingId = useId();

  // Rows down the path: where the lines cross, one per photo, then how long they've run together.
  const rows = galleryImages.length + 2;
  const braid = braidPoints(rows);
  const pathRef = useRef<HTMLElement>(null);
  // Drawn as the path scrolls by; already drawn with reduced motion.
  const drawn = useScrollProgress(pathRef, !reducedMotion, reducedMotion ? 1 : 0);
  // Revealed top to bottom with a clip: dashes don't draw reliably on a stretched, non-scaling stroke.
  const braidStyle = { clipPath: `inset(0 0 ${((1 - drawn) * 100).toFixed(2)}% 0)` } as CSSProperties;

  return (
    <div className="anniversary-template">
      <main ref={containerRef} className={`birthday-template-container tl-lines ${className}`.trim()}>
        <section className="tl-hero" id="top" aria-labelledby="birthday-title">
          {/* Down the outer edges and in along the bottom, clear of the words and the photo. */}
          <svg className="tl-hero-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="tl-line is-you" d="M2 6 C 2 84, 4 98, 40 100" />
            <path className="tl-line is-me" d="M98 6 C 98 84, 96 98, 60 100" />
          </svg>
          <span className="tl-name is-you" aria-hidden="true">{recipientName}</span>
          <span className="tl-name is-me" aria-hidden="true">{senderName}</span>

          {showBackButton && <TemplateBackButton onBack={onBack} />}

          <div className="tl-hero-copy">
            <p className="tl-eyebrow">{occasionLabel}</p>
            <h1 id="birthday-title" className="tl-title">
              {titleParts ? (
                <>
                  <span className="tl-title-lead">{titleParts.lead}</span>{' '}
                  <span className="tl-title-name">{`${titleParts.name}${titleParts.tail}`}</span>
                </>
              ) : (
                <span className="tl-title-lead">{title}</span>
              )}
            </h1>
            <p className="tl-byline">
              Two lines, one story. Love, <strong>{senderName}</strong>
            </p>
          </div>

          <figure className="tl-print">
            <span className="tl-tape" aria-hidden="true" />
            <img src={content.heroImageUrl} alt={heroImageAlt} />
          </figure>
        </section>

        <section ref={pathRef} className="tl-path" aria-labelledby={pathHeadingId}>
          <header className="tl-path-head" data-reveal>
            <p className="tl-kicker">Where our lines meet</p>
            <h2 id={pathHeadingId} className="tl-section-title">Our story, line by line</h2>
          </header>

          <div className="tl-braid" style={{ '--rows': rows } as CSSProperties}>
            <svg
              className="tl-braid-lines"
              viewBox={`0 0 100 ${braid.height}`}
              preserveAspectRatio="none"
              aria-hidden="true"
              style={braidStyle}
            >
              <polyline className="tl-line is-you" points={braid.you} />
              <polyline className="tl-line is-me" points={braid.me} />
            </svg>

            <ol className="tl-knots">
              <li className="tl-knot is-right is-crossing" data-reveal>
                <span className="tl-cross" aria-hidden="true" />
                <div className="tl-knot-card">
                  <p className="tl-knot-kicker">The day our lines crossed</p>
                  <p className="tl-knot-date">
                    {since ? <time dateTime={content.togetherSince}>{formatTogetherDate(since)}</time> : 'And nothing was the same'}
                  </p>
                </div>
              </li>

              {galleryImages.map((image, index) => (
                <li
                  key={`${image.url}-${index}`}
                  className={`tl-knot ${index % 2 === 0 ? 'is-left' : 'is-right'}`}
                  style={indexStyle(index)}
                  data-reveal
                >
                  <span className="tl-cross" aria-hidden="true" />
                  <figure className="tl-photo">
                    <img src={image.url} alt={image.alt} loading="lazy" />
                  </figure>
                </li>
              ))}

              <li className={`tl-knot ${galleryImages.length % 2 === 0 ? 'is-left' : 'is-right'} is-together`} data-reveal>
                <span className="tl-cross" aria-hidden="true" />
                <div className="tl-knot-card">
                  <p className="tl-knot-kicker">Side by side</p>
                  <p className="tl-knot-date">
                    {span && span.totalDays > 0 ? (
                      <>
                        {plural(span.totalDays, 'day')}
                        <span className="tl-knot-note"> and counting</span>
                      </>
                    ) : span ? (
                      'From today, and every day after'
                    ) : (
                      <>
                        {milestone ?? 'Every day'}
                        <span className="tl-knot-note"> and counting</span>
                      </>
                    )}
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section className="tl-letter-section" id="birthday-letter" aria-label={`A letter for ${recipientName}`}>
          <svg className="tl-knot-tie" viewBox="0 0 120 90" aria-hidden="true" data-reveal>
            <path className="tl-line is-you" d="M60 0 C 60 24, 8 22, 14 52 C 20 80, 56 70, 60 90" pathLength={1} />
            <path className="tl-line is-me" d="M60 0 C 60 24, 112 22, 106 52 C 100 80, 64 70, 60 90" pathLength={1} />
          </svg>
          <article className="tl-letter" data-reveal>
            <header className="tl-letter-head">
              <span className="tl-letter-names" aria-hidden="true">
                <span className="is-you">{recipientName}</span> &amp; <span className="is-me">{senderName}</span>
              </span>
              <time dateTime={letterDateIso}>{letterDate}</time>
            </header>
            <p className="tl-greeting">{letterGreeting}</p>
            {letterParagraphs.map((paragraph, index) => (
              <p key={paragraph} className="tl-paragraph" style={indexStyle(index)}>{paragraph}</p>
            ))}
            <p className="tl-signoff" style={indexStyle(letterParagraphs.length)}>
              {letterSignoff}
              <strong>{senderName}</strong>
            </p>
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

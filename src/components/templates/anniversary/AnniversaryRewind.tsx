import { CSSProperties, useId, useRef } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './anniversary.css';
import './anniversaryRewind.css';
import { BirthdayTemplateProps, resolveTemplateContent } from '../birthdaytemplate1/BirthdayTemplate1';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';
import { ANNIVERSARY_SAMPLE_DATA, withoutUndefined } from './anniversarySample';
import {
  formatTogetherDate,
  getTogetherSpan,
  getTogetherYears,
  milestoneFromLabel,
  parseTogetherSince,
  plural,
  prefersReducedMotion,
  twoDigits,
  useTogetherClock,
} from './togetherTime';
import { useCountUp, useScrollProgress, useSeenOnce } from './anniversaryMotion';

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

/** Sprocket holes down each edge of a film frame. */
const SPROCKETS = Array.from({ length: 6 }, (_, index) => index);

/**
 * "Rewind": the story told backwards. The page opens on now, with a live counter of the time
 * together; scrolling rewinds it day by day down a film strip of photos to Day 1, where the
 * letter waits. Then it fast-forwards back to today and on to tomorrow: "Here's to N+1 days".
 */
export default function AnniversaryRewind({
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
  const reducedMotion = useRef(prefersReducedMotion()).current;

  const since = parseTogetherSince(content.togetherSince);
  // With reduced motion the seconds don't tick: the ticker is left out and the counter holds still.
  const now = useTogetherClock(Boolean(since) && !reducedMotion);
  const span = since ? getTogetherSpan(since, now) : null;
  const milestone = milestoneFromLabel(occasionLabel);
  // Newest first: the reel runs backwards in time.
  const frames = [...galleryImages].reverse();
  // Without photos the reel shows a slate per year; without a date either, just the first one.
  const slates: (number | null)[] = since ? getTogetherYears(since, now) : [null];

  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);
  const reelHeadingId = useId();
  const forwardHeadingId = useId();

  // Every counter here is the same count: whole days from the day they got together to today.
  // The odometer rolls it down to 0 as the reel scrolls past, arriving at Day 1.
  const reelRef = useRef<HTMLElement>(null);
  const reelProgress = useScrollProgress(reelRef, Boolean(span) && !reducedMotion);
  const rewoundDays = span ? Math.max(0, Math.round(span.totalDays * (1 - reelProgress))) : 0;

  // Then it spins back up past today to tomorrow's count.
  const forwardRef = useRef<HTMLElement>(null);
  const forwardSeen = useSeenOnce(forwardRef);
  const tomorrow = span ? span.totalDays + 1 : 0;
  const forwardDays = useCountUp(1, tomorrow, forwardSeen, !reducedMotion && tomorrow > 1);

  return (
    <div className="anniversary-template">
      <main ref={containerRef} className={`birthday-template-container ar-rewind ${className}`.trim()}>
        <section className="ar-now" id="top" aria-labelledby="birthday-title">
          <div className="ar-grain" aria-hidden="true" />
          {showBackButton && <TemplateBackButton onBack={onBack} />}

          <div className="ar-now-copy">
            <p className="ar-eyebrow">
              <span className="ar-rec" aria-hidden="true" />
              {occasionLabel}
            </p>
            <h1 id="birthday-title" className="ar-title">
              {titleParts ? (
                <>
                  <span className="ar-title-lead">{titleParts.lead}</span>{' '}
                  <span className="ar-title-name">{`${titleParts.name}${titleParts.tail}`}</span>
                </>
              ) : (
                <span className="ar-title-lead">{title}</span>
              )}
            </h1>
            <p className="ar-byline">
              From <strong>{senderName}</strong>, with love
            </p>

            {(span || milestone) && (
              <div className="ar-clock">
                <p className="ar-clock-label">{span && span.totalDays === 0 ? 'Together since today' : 'Together for'}</p>
                {span && span.totalDays === 0 ? (
                  <p className="ar-clock-value"><span><strong>Day 1</strong></span></p>
                ) : span ? (
                  <>
                    <p className="ar-clock-value">
                      <span><strong>{span.totalDays.toLocaleString()}</strong> {span.totalDays === 1 ? 'day' : 'days'}</span>
                    </p>
                    {/* Ticks every second, so it is hidden from screen readers; the line above says it. */}
                    {!reducedMotion && (
                      <p className="ar-clock-ticker" aria-hidden="true">
                        <span>{twoDigits(span.hours)}</span>:<span>{twoDigits(span.minutes)}</span>:<span>{twoDigits(span.seconds)}</span>
                        <em>and counting</em>
                      </p>
                    )}
                  </>
                ) : (
                  <p className="ar-clock-value"><span><strong>{milestone}</strong></span></p>
                )}
              </div>
            )}

            <a className="ar-rewind-button" href="#ar-reel">
              <span className="ar-rewind-icon" aria-hidden="true">◀◀</span> Rewind our story
            </a>
          </div>

          <figure className="ar-hero-frame">
            <span className="ar-frame-edge is-left" aria-hidden="true">
              {SPROCKETS.map((hole) => <i key={hole} />)}
            </span>
            <img src={content.heroImageUrl} alt={heroImageAlt} />
            <span className="ar-frame-edge is-right" aria-hidden="true">
              {SPROCKETS.map((hole) => <i key={hole} />)}
            </span>
            <figcaption className="ar-frame-caption" aria-hidden="true">NOW ▸ {now.getFullYear()}</figcaption>
          </figure>
        </section>

        <section ref={reelRef} className="ar-reel" id="ar-reel" aria-labelledby={reelHeadingId}>
          <header className="ar-reel-head" data-reveal>
            <p className="ar-kicker">Rewinding</p>
            <h2 id={reelHeadingId} className="ar-section-title">Back to where it all began</h2>
          </header>

          <div className="ar-odometer" aria-hidden="true">
            <span className="ar-odometer-icon">◀◀</span>
            {span ? (
              <>
                <span className="ar-odometer-value">{rewoundDays.toLocaleString()}</span>
                <span className="ar-odometer-label">{rewoundDays === 1 ? 'Day' : 'Days'}</span>
              </>
            ) : (
              <span className="ar-odometer-label">Rewinding</span>
            )}
          </div>
          {span && (
            <p className="visually-hidden">
              {`${plural(span.totalDays, 'day')} together, rewinding to the very first.`}
            </p>
          )}

          <ol className="ar-strip">
            {frames.length > 0
              ? frames.map((image, index) => (
                <li key={`${image.url}-${index}`} className="ar-film-frame" style={indexStyle(index)} data-reveal>
                  <span className="ar-frame-edge is-left" aria-hidden="true">
                    {SPROCKETS.map((hole) => <i key={hole} />)}
                  </span>
                  <img src={image.url} alt={image.alt} loading="lazy" />
                  <span className="ar-frame-edge is-right" aria-hidden="true">
                    {SPROCKETS.map((hole) => <i key={hole} />)}
                  </span>
                  <span className="ar-frame-number" aria-hidden="true">{twoDigits(frames.length - index)}A</span>
                </li>
              ))
              : slates.map((year, index) => (
                <li key={year ?? 'start'} className="ar-film-frame is-slate" style={indexStyle(index)} data-reveal>
                  <span className="ar-frame-edge is-left" aria-hidden="true">
                    {SPROCKETS.map((hole) => <i key={hole} />)}
                  </span>
                  <span className="ar-slate">
                    {year === null
                      ? <span className="ar-slate-year" aria-hidden="true">♥</span>
                      : <span className="ar-slate-year">{year}</span>}
                    <span className="ar-slate-note">
                      {index === slates.length - 1 ? 'Where it began' : `Year ${slates.length - index}`}
                    </span>
                  </span>
                  <span className="ar-frame-edge is-right" aria-hidden="true">
                    {SPROCKETS.map((hole) => <i key={hole} />)}
                  </span>
                </li>
              ))}
          </ol>
        </section>

        <section className="ar-day-one" id="birthday-letter" aria-label={`A letter for ${recipientName}`}>
          <div className="ar-day-one-stamp" data-reveal>
            <span className="ar-flash" aria-hidden="true" />
            <p className="ar-kicker">Day 1</p>
            {since ? (
              <p className="ar-day-one-date">
                It all started on <time dateTime={content.togetherSince}>{formatTogetherDate(since)}</time>
              </p>
            ) : (
              <p className="ar-day-one-date">Where our story starts</p>
            )}
          </div>

          <article className="ar-letter" data-reveal>
            <header className="ar-letter-head">
              <span className="ar-letter-reel" aria-hidden="true" />
              <time dateTime={letterDateIso}>{letterDate}</time>
            </header>
            <p className="ar-greeting">{letterGreeting}</p>
            {letterParagraphs.map((paragraph, index) => (
              <p key={paragraph} className="ar-paragraph" style={indexStyle(index)}>{paragraph}</p>
            ))}
            <p className="ar-signoff" style={indexStyle(letterParagraphs.length)}>
              {letterSignoff}
              <strong>{senderName}</strong>
            </p>
          </article>
        </section>

        <section ref={forwardRef} className="ar-forward" aria-labelledby={forwardHeadingId} data-reveal>
          <p className="ar-kicker">
            <span aria-hidden="true">▶▶ </span>…and every day since
          </p>
          <h2 id={forwardHeadingId} className="ar-section-title">
            {span ? (
              <>
                Here’s to{' '}
                <span className="ar-forward-day">
                  {/* The count-up is decoration; the heading always reads the real number. */}
                  <span aria-hidden="true">{forwardDays.toLocaleString()}</span>
                  <span className="visually-hidden">{tomorrow.toLocaleString()}</span>
                </span>{' '}
                {tomorrow === 1 ? 'day' : 'days'}
              </>
            ) : (
              'Here’s to every day still to come'
            )}
          </h2>
          {span && <p className="ar-forward-note">That’s tomorrow. And I can’t wait.</p>}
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

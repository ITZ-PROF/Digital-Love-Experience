import { CSSProperties, useRef } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './paperWinter.css';
import { BirthdayTemplateProps, resolveTemplateContent } from '../birthdaytemplate1/BirthdayTemplate1';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';
import ChristmasSnow from './ChristmasSnow';
import { christmasCountdown } from './ChristmasEve';
import { CHRISTMAS_SAMPLE_DATA, CHRISTMAS_SAMPLE_HERO, withoutUndefined } from './christmasSample';

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

type HangingKind = 'ball-blue' | 'ball-silver' | 'flake';

/** Strands hanging from the top edge, kept to the sides so the sign stays clear: x (%), drop (px), what hangs. */
const STRANDS: { x: number; drop: number; kind: HangingKind }[] = [
  { x: 2, drop: 120, kind: 'flake' },
  { x: 6, drop: 60, kind: 'ball-silver' },
  { x: 10, drop: 150, kind: 'ball-blue' },
  { x: 14, drop: 90, kind: 'flake' },
  { x: 18, drop: 40, kind: 'ball-blue' },
  { x: 22, drop: 130, kind: 'ball-silver' },
  { x: 26, drop: 70, kind: 'flake' },
  { x: 74, drop: 80, kind: 'flake' },
  { x: 78, drop: 140, kind: 'ball-blue' },
  { x: 82, drop: 50, kind: 'ball-silver' },
  { x: 86, drop: 110, kind: 'flake' },
  { x: 90, drop: 160, kind: 'ball-silver' },
  { x: 94, drop: 70, kind: 'ball-blue' },
  { x: 98, drop: 130, kind: 'flake' },
];

/** A folded-paper fir: each tier has a lit half and a shaded half, like a creased card. */
function PaperTree({ className, tiers = 4 }: { className: string; tiers?: number }) {
  const tierHeight = 100 / (tiers + 0.6);
  const lowest = 4 + (tiers - 1) * tierHeight * 0.78 + tierHeight * 1.25;
  return (
    <svg className={`pw-tree ${className}`} viewBox={`0 0 100 ${Math.ceil(lowest + 12)}`} aria-hidden="true">
      <rect className="pw-tree-trunk" x="44" y={lowest - 8} width="12" height="20" />
      {Array.from({ length: tiers }, (_, index) => {
        const top = 4 + index * tierHeight * 0.78;
        const bottom = top + tierHeight * 1.25;
        const half = 16 + (index + 1) * (32 / tiers);
        return (
          <g key={index}>
            <path className="pw-tree-lit" d={`M50 ${top} L${50 - half} ${bottom} L50 ${bottom - 5} Z`} />
            <path className="pw-tree-shade" d={`M50 ${top} L${50 + half} ${bottom} L50 ${bottom - 5} Z`} />
          </g>
        );
      })}
    </svg>
  );
}

/** Rows of overlapping paper clouds; each layer is a path of round bumps. */
function cloudPath(bumps: number, height: number, seed: number) {
  const width = 1440 / bumps;
  let path = `M0 ${height}`;
  for (let index = 0; index < bumps; index += 1) {
    const rise = 30 + ((index * 37 + seed * 17) % 40);
    path += ` q ${width / 2} ${-rise * 2} ${width} 0`;
  }
  return `${path} V200 H0 Z`;
}

const CLOUD_BACK = cloudPath(9, 110, 1);
const CLOUD_MID = cloudPath(12, 140, 2);
const CLOUD_FRONT = cloudPath(10, 168, 3);

/**
 * "Paper Winter": a papercraft Christmas scene in icy blues. Baubles and paper snowflakes hang
 * on strings, a glittering sign hangs on chains, Santa's sleigh crosses the sky and folded-paper
 * trees stand in layered clouds. The letter is written on stacked sheets beside a scalloped photo.
 */
export default function PaperWinter({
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
  } = content;
  const titleParts = splitTitle(title, recipientName);
  const isUploadedPhoto = content.heroImageUrl !== CHRISTMAS_SAMPLE_HERO;
  const countdown = christmasCountdown();

  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);

  return (
    <div className="christmas-template">
      <main ref={containerRef} className={`birthday-template-container pw-paper ${className}`.trim()}>
        <section className="pw-hero" id="top" aria-labelledby="birthday-title">
          <div className="pw-hangings" aria-hidden="true">
            {STRANDS.map((strand, index) => (
              <span
                key={strand.x}
                className={`pw-strand is-${strand.kind}`}
                style={{ left: `${strand.x}%`, '--drop': `${strand.drop}px`, ...indexStyle(index) } as CSSProperties}
              />
            ))}
          </div>

          <div className="pw-sleigh" aria-hidden="true">
            <svg viewBox="0 0 260 70">
              <g className="pw-reindeer">
                <path d="M196 40 l10 -12 l14 0 l6 -10 l4 2 l-4 10 l8 2 l-2 4 l-10 -1 l-6 8 l-16 0 l-4 12 l-4 0 l2 -12 l-6 10 l-4 -1 z" />
                <path d="M222 18 l-2 -8 m2 8 l4 -7 m-4 7 l6 -2" />
                <path d="M146 44 l10 -12 l14 0 l6 -10 l4 2 l-4 10 l8 2 l-2 4 l-10 -1 l-6 8 l-16 0 l-4 12 l-4 0 l2 -12 l-6 10 l-4 -1 z" />
                <path d="M172 22 l-2 -8 m2 8 l4 -7 m-4 7 l6 -2" />
              </g>
              <path className="pw-reins" d="M62 40 Q 110 30 152 40 M152 40 Q 180 34 202 38" />
              <path className="pw-sleigh-body" d="M8 30 h46 q10 0 10 10 v8 q0 8 -8 8 h-40 q-12 0 -14 -10 z M4 62 h58 q8 0 10 -6" />
              <circle className="pw-santa" cx="34" cy="22" r="9" />
              <path className="pw-santa" d="M26 22 l10 -14 l6 10 z" />
            </svg>
          </div>

          {showBackButton && <TemplateBackButton onBack={onBack} />}

          <div className="pw-hero-copy">
            <p className="pw-eyebrow">{occasionLabel}</p>
            <h1 id="birthday-title" className="pw-title">
              <span className="pw-sign">
                <span className="pw-chain is-left" aria-hidden="true" />
                <span className="pw-chain is-right" aria-hidden="true" />
                <span className="pw-sign-text">{titleParts ? titleParts.lead.replace(/,$/, '') : title}</span>
              </span>
              {titleParts && (
                <span className="pw-banner">
                  <span>{`${titleParts.name}${titleParts.tail}`}</span>
                </span>
              )}
            </h1>
            <p className="pw-byline">
              A little Christmas magic from <strong>{senderName}</strong>
            </p>
            {countdown && <p className="pw-countdown">{countdown}</p>}
            <a className="pw-explore" href="#birthday-letter">
              Read your letter
            </a>
          </div>

          <div className="pw-scene" aria-hidden="true">
            <svg className="pw-clouds is-back" viewBox="0 0 1440 200" preserveAspectRatio="none">
              <path d={CLOUD_BACK} />
            </svg>
            <PaperTree className="is-left-1" tiers={5} />
            <PaperTree className="is-left-2 is-white" tiers={4} />
            <PaperTree className="is-left-3" tiers={4} />
            <PaperTree className="is-right-1" tiers={5} />
            <PaperTree className="is-right-2 is-white" tiers={4} />
            <PaperTree className="is-right-3" tiers={4} />
            <svg className="pw-clouds is-mid" viewBox="0 0 1440 200" preserveAspectRatio="none">
              <path d={CLOUD_MID} />
            </svg>
            <div className="pw-centre-tree">
              <span className="pw-star" />
              <PaperTree className="is-centre" tiers={6} />
              <span className="pw-tree-lights" />
              <span className="pw-gift is-a" />
              <span className="pw-gift is-b" />
              <span className="pw-gift is-c" />
            </div>
            <svg className="pw-clouds is-front" viewBox="0 0 1440 200" preserveAspectRatio="none">
              <path d={CLOUD_FRONT} />
            </svg>
          </div>
        </section>

        <section className="pw-letter-section" id="birthday-letter" aria-label={`A letter for ${recipientName}`}>
          <div className="pw-letter-grid" data-reveal>
            <figure className={`pw-photo ${isUploadedPhoto ? 'is-photo' : ''}`.trim()}>
              <span className="pw-tape" aria-hidden="true" />
              <img src={content.heroImageUrl} alt={heroImageAlt} />
            </figure>

            <article className="pw-letter">
              <header className="pw-letter-head">
                <span className="pw-letter-flake" aria-hidden="true" />
                <time dateTime={letterDateIso}>{letterDate}</time>
              </header>
              <p className="pw-greeting">{letterGreeting}</p>
              {letterParagraphs.map((paragraph, index) => (
                <p key={paragraph} className="pw-paragraph" style={indexStyle(index)}>{paragraph}</p>
              ))}
              <p className="pw-signoff" style={indexStyle(letterParagraphs.length)}>
                {letterSignoff}
                <strong>{senderName}</strong>
              </p>
            </article>
          </div>
        </section>

        <TemplateTail
          content={content}
          galleryTitle="Snowy memories"
          afterQuote={afterQuote}
          showCreateCta={showCreateCta}
          onCreateExperience={onCreateExperience}
        />
      </main>
      <ChristmasSnow />
    </div>
  );
}

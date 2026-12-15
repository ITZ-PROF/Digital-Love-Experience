import { CSSProperties, useRef } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './birthdayRomantic.css';
import {
  BirthdayTemplateProps,
  resolveTemplateContent,
  SAMPLE_HERO_IMAGE,
} from '../birthdaytemplate1/BirthdayTemplate1';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

/** Petals drifting down the hero: horizontal position (%), size scale, fall duration and delay (s). */
const PETALS = [
  { left: 4, scale: 0.9, duration: 13, delay: 0 },
  { left: 14, scale: 0.6, duration: 16, delay: 4 },
  { left: 23, scale: 1.1, duration: 12, delay: 7.5 },
  { left: 35, scale: 0.7, duration: 15, delay: 2 },
  { left: 46, scale: 0.95, duration: 14, delay: 9 },
  { left: 57, scale: 0.65, duration: 17, delay: 5.5 },
  { left: 66, scale: 1, duration: 13, delay: 1 },
  { left: 76, scale: 0.75, duration: 15, delay: 8 },
  { left: 85, scale: 1.05, duration: 12, delay: 3 },
  { left: 94, scale: 0.7, duration: 16, delay: 6.5 },
];

/**
 * "Romantic": cinematic and letter-first. Petals drift over a glowing portrait, then an
 * envelope opens as it scrolls into view and the handwritten letter slides out of it.
 */
export default function BirthdayRomantic({
  className = '',
  heroImageUrl,
  onCreateExperience,
  onBack,
  data,
  showCreateCta = true,
  showBackButton = true,
  afterQuote,
}: BirthdayTemplateProps) {
  const content = resolveTemplateContent({ data, heroImageUrl });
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
  const isUploadedPhoto = content.heroImageUrl !== SAMPLE_HERO_IMAGE;
  const senderInitial = senderName.charAt(0);

  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);

  return (
    <main ref={containerRef} className={`birthday-template-container bt-romantic ${className}`.trim()}>
      <section className="romantic-hero" id="top" aria-labelledby="birthday-title">
        {showBackButton && <TemplateBackButton onBack={onBack} />}

        <div className="romantic-petals" aria-hidden="true">
          {PETALS.map((petal) => (
            <i
              key={petal.left}
              className="romantic-petal"
              style={{
                left: `${petal.left}%`,
                ['--scale' as string]: petal.scale,
                ['--duration' as string]: `${petal.duration}s`,
                ['--delay' as string]: `${petal.delay}s`,
              }}
            />
          ))}
        </div>

        <figure className={`romantic-portrait ${isUploadedPhoto ? 'is-photo' : ''}`.trim()}>
          <img src={content.heroImageUrl} alt={heroImageAlt} />
        </figure>

        <p className="romantic-eyebrow">{occasionLabel}</p>
        <h1 id="birthday-title" className="romantic-title">
          {titleParts ? (
            <>
              <span className="romantic-title-lead">{titleParts.lead}</span>{' '}
              <span className="romantic-title-name">{`${titleParts.name}${titleParts.tail}`}</span>
            </>
          ) : (
            <span className="romantic-title-name">{title}</span>
          )}
        </h1>
        <p className="romantic-byline">
          <span className="romantic-heart" aria-hidden="true">♥</span>
          With love, <strong>{senderName}</strong>
        </p>
        <a className="romantic-scroll" href="#birthday-letter">
          A letter is waiting for you <span aria-hidden="true">↓</span>
        </a>
      </section>

      <section className="romantic-letter" id="birthday-letter" aria-label={`A birthday letter for ${recipientName}`}>
        <div className="romantic-envelope" data-reveal>
          <div className="romantic-pocket" aria-hidden="true">
            <span className="romantic-flap" />
            <span className="romantic-front" />
            <span className="romantic-seal">{senderInitial}</span>
          </div>
          <article className="romantic-paper">
            <header className="romantic-paper-meta">
              <time dateTime={letterDateIso}>{letterDate}</time>
            </header>
            <p className="romantic-greeting">{letterGreeting}</p>
            {letterParagraphs.map((paragraph, index) => (
              <p key={paragraph} className="romantic-paragraph" style={indexStyle(index)}>{paragraph}</p>
            ))}
            <p className="romantic-signoff">
              {letterSignoff}
              <strong>{senderName}</strong>
            </p>
          </article>
        </div>
      </section>

      <TemplateTail
        content={content}
        galleryTitle="Our favourite moments"
        afterQuote={afterQuote}
        showCreateCta={showCreateCta}
        onCreateExperience={onCreateExperience}
      />
    </main>
  );
}

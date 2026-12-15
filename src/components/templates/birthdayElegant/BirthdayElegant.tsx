import { CSSProperties, useRef } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './birthdayElegant.css';
import {
  BirthdayTemplateProps,
  resolveTemplateContent,
  SAMPLE_HERO_IMAGE,
} from '../birthdaytemplate1/BirthdayTemplate1';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';

const indexStyle = (index: number) => ({ '--i': index } as CSSProperties);

/**
 * "Elegant": an editorial page. Large serif type, an arched portrait, thin gold rules and a
 * two-column letter that opens with a drop cap. Motion is limited to slow fades.
 */
export default function BirthdayElegant({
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

  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);

  return (
    <main ref={containerRef} className={`birthday-template-container bt-elegant ${className}`.trim()}>
      <section className="elegant-hero" id="top" aria-labelledby="birthday-title">
        {showBackButton && <TemplateBackButton onBack={onBack} />}

        <div className="elegant-hero-copy">
          <p className="elegant-eyebrow">
            <span aria-hidden="true" />
            {occasionLabel}
            <span aria-hidden="true" />
          </p>
          <h1 id="birthday-title" className="elegant-title">
            {titleParts ? (
              <>
                <span className="elegant-title-lead">{titleParts.lead}</span>{' '}
                <span className="elegant-title-name">{`${titleParts.name}${titleParts.tail}`}</span>
              </>
            ) : (
              <span className="elegant-title-lead">{title}</span>
            )}
          </h1>
          <p className="elegant-byline">
            With love from <strong>{senderName}</strong>
          </p>
          <a className="elegant-scroll" href="#birthday-letter">
            Read your letter <span aria-hidden="true">↓</span>
          </a>
        </div>

        <figure className={`elegant-arch ${isUploadedPhoto ? 'is-photo' : ''}`.trim()}>
          <img src={content.heroImageUrl} alt={heroImageAlt} />
        </figure>
      </section>

      <section className="elegant-letter" id="birthday-letter" aria-label={`A birthday letter for ${recipientName}`}>
        <div className="elegant-letter-inner" data-reveal>
          <aside className="elegant-letter-aside">
            <p className="elegant-letter-label">A letter for you</p>
            <time dateTime={letterDateIso}>{letterDate}</time>
            <span className="elegant-monogram" aria-hidden="true">{senderName.charAt(0)}</span>
          </aside>
          <div className="elegant-letter-body">
            <p className="elegant-greeting">{letterGreeting}</p>
            {letterParagraphs.map((paragraph, index) => (
              <p
                key={paragraph}
                className={`elegant-paragraph ${index === 0 ? 'has-drop-cap' : ''}`.trim()}
                style={indexStyle(index)}
              >
                {paragraph}
              </p>
            ))}
            <p className="elegant-signoff" style={indexStyle(letterParagraphs.length)}>
              {letterSignoff}
              <strong>{senderName}</strong>
            </p>
          </div>
        </div>
      </section>

      <TemplateTail
        content={content}
        galleryTitle="Moments to remember"
        afterQuote={afterQuote}
        showCreateCta={showCreateCta}
        onCreateExperience={onCreateExperience}
      />
    </main>
  );
}

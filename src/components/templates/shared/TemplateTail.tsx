import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import MomentsGallery from '../birthdaytemplate1/MomentsGallery';
import type { BirthdayTemplateData } from '../birthdaytemplate1/BirthdayTemplate1';

interface TemplateTailProps {
  content: BirthdayTemplateData;
  /** Off for templates that place the photos themselves (e.g. the memory book). */
  showGallery?: boolean;
  galleryTitle?: string;
  afterQuote?: ReactNode;
  showCreateCta: boolean;
  onCreateExperience?: () => void;
}

/**
 * The end of every birthday template: photo collage, quote, the recipient's reply, the
 * "create your own" call to action and the footer. Each template restyles it from its own CSS.
 */
export default function TemplateTail({
  content,
  showGallery = true,
  galleryTitle,
  afterQuote,
  showCreateCta,
  onCreateExperience,
}: TemplateTailProps) {
  const navigate = useNavigate();
  const { galleryImages, quoteText, quoteAuthor, closingKicker, closingTitle, buttonLabel, copyright } = content;

  return (
    <>
      {showGallery && <MomentsGallery images={galleryImages} title={galleryTitle} />}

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
          <button
            className="btn-primary"
            type="button"
            onClick={() => (onCreateExperience ? onCreateExperience() : navigate('/form'))}
          >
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
    </>
  );
}

import { KeyboardEvent, TouchEvent, useRef, useState } from 'react';
import '../birthdaytemplate1/birthdayTemplate1.css';
import './birthdayMemoryBook.css';
import {
  BirthdayTemplateData,
  BirthdayTemplateProps,
  resolveTemplateContent,
  SAMPLE_HERO_IMAGE,
} from '../birthdaytemplate1/BirthdayTemplate1';
import { GalleryImage } from '../birthdaytemplate1/MomentsGallery';
import { splitTitle, useScrollReveals } from '../shared/useScrollReveals';
import TemplateBackButton from '../shared/TemplateBackButton';
import TemplateTail from '../shared/TemplateTail';

const SWIPE_THRESHOLD_PX = 40;

export type MemoryBookPage =
  | { kind: 'opening'; photo: GalleryImage; isSampleArt: boolean }
  | { kind: 'message'; text: string; photo?: GalleryImage }
  | { kind: 'collage'; photos: GalleryImage[] }
  | { kind: 'closing' };

/**
 * Lays the experience out as book pages: the hero photo opens the book, each paragraph of the
 * message gets its own page (paired with the next memory photo when there is one), any photos
 * left over share a collage page, and the sign-off closes the book.
 */
export function buildMemoryBookPages(content: BirthdayTemplateData): MemoryBookPage[] {
  const photos = content.galleryImages;
  const pages: MemoryBookPage[] = [{
    kind: 'opening',
    photo: { url: content.heroImageUrl, alt: content.heroImageAlt },
    isSampleArt: content.heroImageUrl === SAMPLE_HERO_IMAGE,
  }];
  content.letterParagraphs.forEach((text, index) => {
    pages.push({ kind: 'message', text, photo: photos[index] });
  });
  const leftover = photos.slice(content.letterParagraphs.length);
  if (leftover.length > 0) pages.push({ kind: 'collage', photos: leftover });
  pages.push({ kind: 'closing' });
  return pages;
}

/**
 * "Memory Book": a cloth-bound cover, then scrapbook pages turned one at a time with the
 * buttons, a swipe, or the arrow keys.
 */
export default function BirthdayMemoryBook({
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
    letterDate,
    letterDateIso,
    letterGreeting,
    letterSignoff,
  } = content;
  const titleParts = splitTitle(title, recipientName);
  const pages = buildMemoryBookPages(content);
  const pageCount = pages.length;

  const [pageIndex, setPageIndex] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const touchStartX = useRef<number | null>(null);
  const containerRef = useRef<HTMLElement>(null);
  useScrollReveals(containerRef);

  // Clamp in case the content (and so the number of pages) shrinks while the book is open.
  const currentIndex = Math.min(pageIndex, pageCount - 1);
  const page = pages[currentIndex];

  const goTo = (index: number) => {
    if (index < 0 || index >= pageCount || index === currentIndex) return;
    setDirection(index > currentIndex ? 'forward' : 'back');
    setPageIndex(index);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') goTo(currentIndex + 1);
    if (event.key === 'ArrowLeft') goTo(currentIndex - 1);
  };

  const handleTouchEnd = (event: TouchEvent) => {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) >= SWIPE_THRESHOLD_PX) goTo(currentIndex + (distance < 0 ? 1 : -1));
  };

  const renderPhoto = (photo: GalleryImage, extraClass = '') => (
    <figure className={`memory-photo ${extraClass}`.trim()}>
      <img src={photo.url} alt={photo.alt} />
    </figure>
  );

  const renderPage = () => {
    switch (page.kind) {
      case 'opening':
        return (
          <>
            <div className="memory-page memory-page-left">
              {renderPhoto(page.photo, page.isSampleArt ? 'is-sample-art' : '')}
            </div>
            <div className="memory-page memory-page-right">
              <p className="memory-page-kicker">For {recipientName}</p>
              <p className="memory-page-heading">{letterGreeting}</p>
              <time className="memory-page-date" dateTime={letterDateIso}>{letterDate}</time>
              <p className="memory-page-hint">Turn the page <span aria-hidden="true">→</span></p>
            </div>
          </>
        );
      case 'message':
        return (
          <>
            <div className="memory-page memory-page-left">
              {page.photo
                ? renderPhoto(page.photo)
                : <span className="memory-sticker" aria-hidden="true">{currentIndex}</span>}
            </div>
            <div className="memory-page memory-page-right">
              <p className="memory-page-text">{page.text}</p>
            </div>
          </>
        );
      case 'collage':
        return (
          <div className="memory-page memory-page-full">
            <p className="memory-page-kicker">More of our moments</p>
            <ul className={`memory-collage memory-collage-${Math.min(page.photos.length, 4)}`}>
              {page.photos.map((photo) => (
                <li key={photo.url}>{renderPhoto(photo)}</li>
              ))}
            </ul>
          </div>
        );
      case 'closing':
      default:
        return (
          <>
            <div className="memory-page memory-page-left">
              <span className="memory-sticker is-heart" aria-hidden="true">♥</span>
            </div>
            <div className="memory-page memory-page-right">
              <p className="memory-page-text">{letterSignoff}</p>
              <p className="memory-page-signature">{senderName}</p>
              {/* The occasion's greeting, e.g. "Happy Birthday, Eleanor!" or "Merry Christmas, Ama!". */}
              <p className="memory-page-kicker">{title}</p>
            </div>
          </>
        );
    }
  };

  return (
    <main ref={containerRef} className={`birthday-template-container bt-memory ${className}`.trim()}>
      <section className="memory-cover" id="top" aria-labelledby="birthday-title">
        {showBackButton && <TemplateBackButton onBack={onBack} />}
        <div className="memory-cover-book">
          <span className="memory-cover-spine" aria-hidden="true" />
          <span className="memory-cover-corner is-top" aria-hidden="true" />
          <span className="memory-cover-corner is-bottom" aria-hidden="true" />
          <p className="memory-cover-eyebrow">{occasionLabel}</p>
          <h1 id="birthday-title" className="memory-cover-title">
            {titleParts ? (
              <>
                <span className="memory-cover-lead">{titleParts.lead}</span>{' '}
                <span className="memory-cover-name">{`${titleParts.name}${titleParts.tail}`}</span>
              </>
            ) : (
              <span className="memory-cover-name">{title}</span>
            )}
          </h1>
          <p className="memory-cover-byline">A memory book from {senderName}</p>
        </div>
        <a className="memory-open-link" href="#birthday-letter">
          Open the book <span aria-hidden="true">↓</span>
        </a>
      </section>

      <section
        className="memory-book"
        id="birthday-letter"
        aria-label={`A memory book for ${recipientName}`}
        onKeyDown={handleKeyDown}
        data-reveal
      >
        <div
          key={currentIndex}
          className={`memory-spread is-${page.kind} is-turning-${direction}`}
          onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }}
          onTouchEnd={handleTouchEnd}
        >
          {renderPage()}
          <span className="memory-page-number" aria-hidden="true">{currentIndex + 1}</span>
        </div>

        <nav className="memory-controls" aria-label="Book pages">
          <button
            type="button"
            className="memory-turn is-prev"
            onClick={() => goTo(currentIndex - 1)}
            disabled={currentIndex === 0}
          >
            <span aria-hidden="true">‹</span> Previous<span className="memory-turn-label">&nbsp;page</span>
          </button>
          <p className="memory-page-status" aria-live="polite">
            Page {currentIndex + 1} of {pageCount}
          </p>
          <button
            type="button"
            className="memory-turn is-next"
            onClick={() => goTo(currentIndex + 1)}
            disabled={currentIndex === pageCount - 1}
          >
            Next<span className="memory-turn-label">&nbsp;page</span> <span aria-hidden="true">›</span>
          </button>
        </nav>
        <ol className="memory-dots">
          {pages.map((bookPage, index) => (
            // Pages have no stable id of their own; their position is their identity.
            <li key={`${bookPage.kind}-${index}`}>
              <button
                type="button"
                className="memory-dot"
                onClick={() => goTo(index)}
                aria-label={`Go to page ${index + 1}`}
                aria-current={index === currentIndex ? 'page' : undefined}
              />
            </li>
          ))}
        </ol>
      </section>

      <TemplateTail
        content={content}
        showGallery={false}
        afterQuote={afterQuote}
        showCreateCta={showCreateCta}
        onCreateExperience={onCreateExperience}
      />
    </main>
  );
}

import { CSSProperties, TouchEvent, useCallback, useEffect, useId, useRef, useState } from 'react';

export interface GalleryImage {
  url: string;
  alt: string;
}

interface MomentsGalleryProps {
  images: GalleryImage[];
  title?: string;
}

const SWIPE_THRESHOLD_PX = 40;

/** "Our moments" collage; tapping a photo opens it full-screen with previous/next. */
export default function MomentsGallery({ images, title = 'Our moments' }: MomentsGalleryProps) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStartX = useRef<number | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const count = images.length;

  const close = useCallback(() => setOpenIndex(null), []);
  const step = useCallback((delta: number) => {
    setOpenIndex((current) => (current === null ? current : (current + delta + count) % count));
  }, [count]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (openIndex !== null && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (openIndex === null && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [openIndex]);

  if (count === 0) return null;
  const current = openIndex === null ? null : images[openIndex];

  const handleTouchEnd = (event: TouchEvent) => {
    if (touchStartX.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) >= SWIPE_THRESHOLD_PX) step(distance < 0 ? 1 : -1);
  };

  return (
    <section className="moments-section" aria-labelledby={headingId} data-reveal>
      <p className="moments-kicker">Memories</p>
      <h2 id={headingId} className="moments-title">{title}</h2>
      <ul className={`moments-grid moments-count-${count}`}>
        {images.map((image, index) => (
          <li key={image.url} className="moments-item" style={{ '--i': index } as CSSProperties}>
            <button
              type="button"
              className="moments-tile"
              onClick={() => setOpenIndex(index)}
              aria-label={`Open photo ${index + 1} of ${count}`}
            >
              <img src={image.url} alt={image.alt} loading="lazy" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="moments-lightbox"
        aria-label={current ? `Photo ${(openIndex ?? 0) + 1} of ${count}` : 'Photo viewer'}
        onClose={close}
        onCancel={close}
        onClick={(event) => {
          // A click on the dark backdrop (the dialog itself, not its contents) closes it.
          if (event.target === event.currentTarget) close();
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') step(1);
          if (event.key === 'ArrowLeft') step(-1);
        }}
        onTouchStart={(event) => { touchStartX.current = event.touches[0].clientX; }}
        onTouchEnd={handleTouchEnd}
      >
        {current && (
          <div className="moments-lightbox-frame">
            <img className="moments-lightbox-image" src={current.url} alt={current.alt} />
            <p className="moments-lightbox-count" aria-live="polite">{(openIndex ?? 0) + 1} / {count}</p>
            {count > 1 && (
              <>
                <button type="button" className="moments-lightbox-nav is-prev" onClick={() => step(-1)} aria-label="Previous photo">‹</button>
                <button type="button" className="moments-lightbox-nav is-next" onClick={() => step(1)} aria-label="Next photo">›</button>
              </>
            )}
            <button type="button" className="moments-lightbox-close" onClick={close} aria-label="Close photo viewer">×</button>
          </div>
        )}
      </dialog>
    </section>
  );
}

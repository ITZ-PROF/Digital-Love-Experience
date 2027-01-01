import { ComponentType } from 'react';
import BirthdayTemplate1, { BirthdayTemplateProps } from './BirthdayTemplate1';
import MusicToggle from './MusicToggle';
import RecipientReply from './RecipientReply';
import { useBackgroundMusic } from './useBackgroundMusic';
import balloons from '../../../assets/sample-gallery/balloons.jpg';
import cake from '../../../assets/sample-gallery/cake.jpg';
import friends from '../../../assets/sample-gallery/friends.jpg';
import candles from '../../../assets/sample-gallery/candles.jpg';
import cabin from '../../../assets/christmas/sample-cabin.svg';
import cocoa from '../../../assets/christmas/sample-cocoa.svg';
import { ANNIVERSARY_SAMPLE_DATA } from '../anniversary/anniversarySample';

/** CC0 sample photos (see assets/sample-gallery/CREDITS.md) so the preview shows a real collage. */
const SAMPLE_GALLERY = [
  { url: balloons, alt: 'A pile of colourful balloons' },
  { url: cake, alt: 'A birthday cake with lit candles' },
  { url: friends, alt: 'Friends celebrating at sunset' },
  { url: candles, alt: 'Candles spelling birthday' },
];

/** Christmas previews leave out the cake and candles. */
const CHRISTMAS_SAMPLE_GALLERY = [
  { url: friends, alt: 'Friends celebrating together' },
  { url: cabin, alt: 'A snowy cabin under the moon' },
  { url: cocoa, alt: 'A mug of hot cocoa with marshmallows' },
];

/** Each occasion's own sample photos; birthday's are the default. */
const SAMPLE_GALLERIES: Record<string, { url: string; alt: string }[]> = {
  christmas: CHRISTMAS_SAMPLE_GALLERY,
  anniversary: ANNIVERSARY_SAMPLE_DATA.galleryImages ?? [],
};

interface TemplateProductPreviewProps {
  /** The template to show; defaults to the original birthday letter. */
  template?: ComponentType<BirthdayTemplateProps>;
  /** Palette/theme classes, e.g. "experience-color-green experience-theme-dark". */
  className: string;
  occasion: string;
  musicEnabled: boolean;
}

/**
 * The template as the finished experience page: music, a photo collage and the reply panel.
 * It leaves out the recipient-only parts: the "Make A Wish" reveal and the "create your own"
 * ending. Music starts from a "Play music" button; replies here are never sent.
 */
export default function TemplateProductPreview({
  template: Template = BirthdayTemplate1,
  className,
  occasion,
  musicEnabled,
}: TemplateProductPreviewProps) {
  const music = useBackgroundMusic(musicEnabled, occasion);

  return (
    <>
      <Template
        className={`template-picker-full-preview ${className}`}
        data={{
          galleryImages: SAMPLE_GALLERIES[occasion.toLowerCase()] ?? SAMPLE_GALLERY,
          // Match what a real experience shows: no quote author, and the real footer line.
          quoteAuthor: '',
          copyright: ['Made with love for Eleanor.'],
        }}
        showCreateCta={false}
        showBackButton={false}
        afterQuote={<RecipientReply token="" senderName="Thomas" reply={null} demo />}
      />
      {music.hasMusic && (
        <MusicToggle
          className={className}
          state={music.state}
          onToggle={music.toggleMuted}
          onStart={() => music.start({ withGiftSound: false })}
        />
      )}
    </>
  );
}

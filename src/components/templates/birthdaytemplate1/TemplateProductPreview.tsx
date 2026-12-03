import BirthdayTemplate1 from './BirthdayTemplate1';
import BirthdayReveal from './BirthdayReveal';
import MusicToggle from './MusicToggle';
import RecipientReply from './RecipientReply';
import { useBackgroundMusic } from './useBackgroundMusic';
import balloons from '../../../assets/sample-gallery/balloons.jpg';
import cake from '../../../assets/sample-gallery/cake.jpg';
import friends from '../../../assets/sample-gallery/friends.jpg';
import candles from '../../../assets/sample-gallery/candles.jpg';

/** CC0 sample photos (see assets/sample-gallery/CREDITS.md) so the preview shows a real collage. */
const SAMPLE_GALLERY = [
  { url: balloons, alt: 'A pile of colourful balloons' },
  { url: cake, alt: 'A birthday cake with lit candles' },
  { url: friends, alt: 'Friends celebrating at sunset' },
  { url: candles, alt: 'Candles spelling birthday' },
];

interface TemplateProductPreviewProps {
  /** Palette/theme classes, e.g. "experience-color-green experience-theme-dark". */
  className: string;
  occasion: string;
  musicEnabled: boolean;
}

/**
 * The template exactly as a recipient experiences it: the Make A Wish reveal, the gift
 * opening, music, the full page with a photo collage and the reply panel. It leaves out the
 * "create your own" ending, which only recipients see. Replies here are never sent.
 */
export default function TemplateProductPreview({ className, occasion, musicEnabled }: TemplateProductPreviewProps) {
  const music = useBackgroundMusic(musicEnabled, occasion);

  return (
    <BirthdayReveal className={className} onOpen={music.start}>
      <BirthdayTemplate1
        className={`template-picker-full-preview ${className}`}
        data={{
          galleryImages: SAMPLE_GALLERY,
          // Match what a real experience shows: no quote author, and the real footer line.
          quoteAuthor: '',
          copyright: ['Made with love for Eleanor.'],
        }}
        showCreateCta={false}
        showBackButton={false}
        afterQuote={<RecipientReply token="" senderName="Thomas" reply={null} demo />}
      />
      <MusicToggle state={music.state} onToggle={music.toggleMuted} />
    </BirthdayReveal>
  );
}

import type { BirthdayTemplateData } from '../birthdaytemplate1/BirthdayTemplate1';
import anniversaryHero from '../../../assets/anniversary/anniversary-hero.svg';
import memoryCoffee from '../../../assets/anniversary/memory-coffee.svg';
import memoryBeach from '../../../assets/anniversary/memory-beach.svg';
import memoryLights from '../../../assets/anniversary/memory-lights.svg';
import memoryHome from '../../../assets/anniversary/memory-home.svg';

export { withoutUndefined } from '../christmas/christmasSample';

/** The artwork shown until the creator uploads a photo. */
export const ANNIVERSARY_SAMPLE_HERO = anniversaryHero;

/** What an anniversary template shows before the creator's own details are filled in. */
export const ANNIVERSARY_SAMPLE_DATA: Partial<BirthdayTemplateData> = {
  occasionLabel: 'CELEBRATING FIVE YEARS',
  title: 'Happy Anniversary, Eleanor!',
  heroImageUrl: anniversaryHero,
  heroImageAlt: 'Two golden rings linked together under a crescent moon',
  togetherSince: '2021-02-14',
  letterGreeting: 'My love, Eleanor,',
  letterParagraphs: [
    'Five years ago I had no idea that one ordinary afternoon would turn into the best thing that ever happened to me. Every day since has been a little brighter because you were in it.',
    'Thank you for the laughter, the patience, the long talks and the quiet evenings. I would choose you again, every single day, and I cannot wait to see what the next chapter holds for us.',
  ],
  letterSignoff: 'Yours, always,',
  galleryImages: [
    { url: memoryCoffee, alt: 'Illustration: two coffee cups on a café table, our first date' },
    { url: memoryBeach, alt: 'Illustration: two people watching the sun set over the sea' },
    { url: memoryLights, alt: 'Illustration: dancing together under string lights' },
    { url: memoryHome, alt: 'Illustration: a little house with a heart over the door' },
  ],
  quoteText: 'Grow old along with me! The best is yet to be.',
  quoteAuthor: 'Robert Browning',
  closingKicker: 'Celebrating someone you love?',
  closingTitle: 'Create a personalised anniversary page for the one who shares your story.',
  copyright: ['Made with love for Eleanor, five years on.'],
};

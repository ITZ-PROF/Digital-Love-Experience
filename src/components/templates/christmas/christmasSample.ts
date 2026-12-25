import type { BirthdayTemplateData } from '../birthdaytemplate1/BirthdayTemplate1';
import christmasHero from '../../../assets/christmas/christmas-hero.svg';

/** The artwork shown until the creator uploads a photo. */
export const CHRISTMAS_SAMPLE_HERO = christmasHero;

/** What a Christmas template shows before the creator's own details are filled in. */
export const CHRISTMAS_SAMPLE_DATA: Partial<BirthdayTemplateData> = {
  occasionLabel: 'SEASON’S GREETINGS',
  title: 'Merry Christmas, Eleanor!',
  heroImageUrl: christmasHero,
  heroImageAlt: 'Illustration of a decorated Christmas tree with presents',
  letterGreeting: 'Dearest Eleanor,',
  letterDate: 'December 25th, 2026',
  letterDateIso: '2026-12-25',
  letterParagraphs: [
    'Of all the gifts this season brings, having you in my life is the one I treasure most. Your warmth turns ordinary days into something worth celebrating, and this Christmas I wanted you to know just how much you mean to me.',
    'Thank you for every laugh, every kindness and every moment we have shared this year. May your days be merry, your heart be full, and the new year bring you everything you hope for.',
  ],
  letterSignoff: 'With love this Christmas,',
  quoteText: 'Christmas is not a time nor a season, but a state of mind.',
  quoteAuthor: 'Calvin Coolidge',
  closingKicker: 'Want to make someone’s Christmas?',
  closingTitle: 'Create a personalised Christmas page for the people you love.',
  copyright: ['Made with love for Eleanor this Christmas.'],
};

/** Keeps the sample's value wherever the real data leaves a field unset. */
export function withoutUndefined(data: Partial<BirthdayTemplateData> = {}): Partial<BirthdayTemplateData> {
  return Object.fromEntries(
    Object.entries(data).filter(([, value]) => value !== undefined)
  ) as Partial<BirthdayTemplateData>;
}

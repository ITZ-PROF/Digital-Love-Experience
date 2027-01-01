import type { BirthdayTemplateOption } from '../birthdayTemplates';
import AnniversaryRewind from './AnniversaryRewind';
import AnniversaryStars from './AnniversaryStars';
import AnniversaryTwoLines from './AnniversaryTwoLines';
import rewindThumbnail from '../../../assets/anniversary/thumb-rewind.svg';
import starsThumbnail from '../../../assets/anniversary/thumb-stars.svg';
import twoLinesThumbnail from '../../../assets/anniversary/thumb-two-lines.svg';

/** Every anniversary template, in the order the builder shows them. */
export const ANNIVERSARY_TEMPLATES: BirthdayTemplateOption[] = [
  {
    id: 'anniversary-rewind',
    name: 'Rewind',
    description: 'Your story told backwards: a live counter of your time together rewinds down a film strip of photos to Day 1, where the letter waits.',
    thumbnail: rewindThumbnail,
    component: AnniversaryRewind,
  },
  {
    id: 'anniversary-stars',
    name: 'Written in Our Stars',
    description: 'A night sky where every photo is a star: join them one by one to draw a heart-shaped constellation and open the letter.',
    thumbnail: starsThumbnail,
    component: AnniversaryStars,
  },
  {
    id: 'anniversary-two-lines',
    name: 'Two Lines',
    description: 'Two hand-drawn lines, one for each of you, cross on the day you met and braid down the page past your photos into a knot around the letter.',
    thumbnail: twoLinesThumbnail,
    component: AnniversaryTwoLines,
  },
];

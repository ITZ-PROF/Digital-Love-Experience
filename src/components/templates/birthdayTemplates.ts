import { ComponentType } from 'react';
import BirthdayTemplate1, { BirthdayTemplateProps } from './birthdaytemplate1/BirthdayTemplate1';
import BirthdayElegant from './birthdayElegant/BirthdayElegant';
import BirthdayRomantic from './birthdayRomantic/BirthdayRomantic';
import BirthdayMemoryBook from './birthdayMemoryBook/BirthdayMemoryBook';
import letterThumbnail from '../../assets/templateimage.svg';
import elegantThumbnail from '../../assets/template-thumbnails/elegant.svg';
import romanticThumbnail from '../../assets/template-thumbnails/romantic.svg';
import memoryBookThumbnail from '../../assets/template-thumbnails/memory-book.svg';
import { DEFAULT_BIRTHDAY_TEMPLATE_KEY } from './birthdayTemplateKeys';

export { DEFAULT_BIRTHDAY_TEMPLATE_KEY, isBirthdayTemplateKey } from './birthdayTemplateKeys';

/** A template the builder offers, for any occasion. */
export interface BirthdayTemplateOption {
  /** Stored on the experience as `templateKey`. */
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  component: ComponentType<BirthdayTemplateProps>;
}

/** Every birthday template, in the order the builder shows them. */
export const BIRTHDAY_TEMPLATES: BirthdayTemplateOption[] = [
  {
    id: DEFAULT_BIRTHDAY_TEMPLATE_KEY,
    name: 'Birthday Letter',
    description: 'A warm, letter-style birthday celebration with confetti.',
    thumbnail: letterThumbnail,
    component: BirthdayTemplate1,
  },
  {
    id: 'birthday-elegant',
    name: 'Elegant',
    description: 'Minimal and refined: serif type, an arched portrait and gold details.',
    thumbnail: elegantThumbnail,
    component: BirthdayElegant,
  },
  {
    id: 'birthday-romantic',
    name: 'Romantic',
    description: 'Drifting petals and a handwritten letter that slides out of its envelope.',
    thumbnail: romanticThumbnail,
    component: BirthdayRomantic,
  },
  {
    id: 'birthday-memory-book',
    name: 'Memory Book',
    description: 'A keepsake book: turn the pages to see each photo with your message.',
    thumbnail: memoryBookThumbnail,
    component: BirthdayMemoryBook,
  },
];

export function getBirthdayTemplate(templateKey: string | null | undefined): BirthdayTemplateOption | undefined {
  return BIRTHDAY_TEMPLATES.find((template) => template.id === templateKey);
}

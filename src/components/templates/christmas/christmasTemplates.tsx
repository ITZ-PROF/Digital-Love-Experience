import type { BirthdayTemplateOption } from '../birthdayTemplates';
import ChristmasEve from './ChristmasEve';
import PaperWinter from './PaperWinter';
import christmasEveThumbnail from '../../../assets/christmas/thumb-christmas-eve.svg';
import paperWinterThumbnail from '../../../assets/christmas/thumb-paper-winter.svg';

/** Every Christmas template, in the order the builder shows them. */
export const CHRISTMAS_TEMPLATES: BirthdayTemplateOption[] = [
  {
    id: 'christmas-eve',
    name: 'Christmas Eve',
    description: 'Fairy lights, your photo hung on the tree as a bauble, a postcard from the North Pole and presents to unwrap.',
    thumbnail: christmasEveThumbnail,
    component: ChristmasEve,
  },
  {
    id: 'christmas-paper-winter',
    name: 'Paper Winter',
    description: 'A papercraft winter scene: hanging baubles, a glittering sign on chains, Santa’s sleigh and folded-paper trees in the clouds.',
    thumbnail: paperWinterThumbnail,
    component: PaperWinter,
  },
];

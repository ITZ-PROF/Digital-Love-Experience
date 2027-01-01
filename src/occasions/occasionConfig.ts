import { BIRTHDAY_TEMPLATE_KEYS } from '../components/templates/birthdayTemplateKeys';

/**
 * Every occasion the builder offers: its wording and which template keys belong to it. Kept
 * free of components so validation and data mapping can use it cheaply; the components live in
 * occasionTemplates.ts. Must match `occasion` and `templateKey` in
 * backend/src/utils/experienceValidation.js.
 */
export const CHRISTMAS_TEMPLATE_KEYS = [
    'christmas-eve',
    'christmas-paper-winter',
] as const;

export const ANNIVERSARY_TEMPLATE_KEYS = [
    'anniversary-rewind',
    'anniversary-stars',
    'anniversary-two-lines',
] as const;

export interface OccasionConfig {
    id: string;
    /** Shown in the occasion dropdown and headings, e.g. "Christmas". */
    label: string;
    templateKeys: readonly string[];
    /** The page title, e.g. "Merry Christmas, Ama!". */
    title: (recipientName: string) => string;
    /** The small line above the title when there's no milestone. */
    celebrationLabel: string;
    /** Whether the form asks for a milestone ("Thirty years"). */
    hasMilestone: boolean;
    /** Whether the form asks when the couple got together (anniversaries). */
    hasTogetherSince?: boolean;
}

export const OCCASION_CONFIGS: OccasionConfig[] = [
    {
        id: 'birthday',
        label: 'Birthday',
        templateKeys: BIRTHDAY_TEMPLATE_KEYS,
        title: (name) => `Happy Birthday, ${name}!`,
        celebrationLabel: 'A BIRTHDAY CELEBRATION',
        hasMilestone: true,
    },
    {
        id: 'christmas',
        label: 'Christmas',
        templateKeys: CHRISTMAS_TEMPLATE_KEYS,
        title: (name) => `Merry Christmas, ${name}!`,
        celebrationLabel: 'SEASON’S GREETINGS',
        hasMilestone: false,
    },
    {
        id: 'anniversary',
        label: 'Anniversary',
        templateKeys: ANNIVERSARY_TEMPLATE_KEYS,
        title: (name) => `Happy Anniversary, ${name}!`,
        celebrationLabel: 'OUR LOVE STORY',
        hasMilestone: true,
        hasTogetherSince: true,
    },
];

export function getOccasionConfig(occasion: string | null | undefined): OccasionConfig | undefined {
    const id = (occasion ?? '').toLowerCase();
    return OCCASION_CONFIGS.find((config) => config.id === id);
}

export function isTemplateKeyForOccasion(occasion: string | null | undefined, templateKey: string | null | undefined): boolean {
    return Boolean(templateKey && getOccasionConfig(occasion)?.templateKeys.includes(templateKey));
}

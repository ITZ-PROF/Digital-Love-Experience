import { BirthdayTemplateData } from '../components/templates/birthdaytemplate1/BirthdayTemplate1';
import { Experience } from '../services/experience.service';
import { DEFAULT_GREETING, DEFAULT_SIGNOFF, formatLetterLine } from './letterPresets';
import { getOccasionConfig } from '../occasions/occasionConfig';

type ExperienceTemplateSource = Pick<
    Experience,
    | 'recipientName'
    | 'creatorName'
    | 'occasion'
    | 'milestone'
    | 'togetherSince'
    | 'heroImageUrl'
    | 'galleryImageUrls'
    | 'heartfeltMessage'
    | 'letterGreeting'
    | 'letterSignoff'
    | 'quoteText'
    | 'createdAt'
    | 'firstOpenedAt'
>;

/** "Thirty years" -> "CELEBRATING THIRTY YEARS"; without a milestone, a fixed line per occasion. */
function getOccasionLabel(occasion: string, milestone?: string | null): string {
    const config = getOccasionConfig(occasion);
    const trimmedMilestone = milestone?.trim();
    // Only occasions that ask for a milestone show one (e.g. not Christmas).
    if (trimmedMilestone && config?.hasMilestone !== false) return `Celebrating ${trimmedMilestone}`.toUpperCase();
    return config?.celebrationLabel ?? `A ${occasion} CELEBRATION`.toUpperCase();
}

export function toBirthdayTemplateData(
    experience: ExperienceTemplateSource
): Partial<BirthdayTemplateData> {
    const recipientName = experience.recipientName || 'Someone special';
    const senderName = experience.creatorName || 'Someone who cares';
    const occasion = experience.occasion || 'special occasion';
    const occasionConfig = getOccasionConfig(occasion);
    // Dated the day the recipient first opened the link. Until then (drafts, the creator's own
    // previews), show today: the date the recipient would see if they opened it now.
    const letterDate = experience.firstOpenedAt ? new Date(experience.firstOpenedAt) : new Date();
    const message = experience.heartfeltMessage.trim();

    return {
        recipientName,
        senderName,
        occasionLabel: getOccasionLabel(occasion, experience.milestone),
        title: occasionConfig
            ? occasionConfig.title(recipientName)
            : `Celebrating you, ${recipientName}!`,
        heroImageUrl: experience.heroImageUrl || undefined,
        heroImageAlt: experience.heroImageUrl
            ? `Photo for ${recipientName}`
            : 'Celebration illustration',
        letterDate: letterDate.toLocaleDateString(undefined, {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        }),
        letterDateIso: letterDate.toISOString().slice(0, 10),
        letterGreeting: formatLetterLine(experience.letterGreeting, DEFAULT_GREETING, recipientName),
        letterParagraphs: message ? message.split(/\n{2,}/).filter(Boolean) : ['A message made with love.'],
        letterSignoff: formatLetterLine(experience.letterSignoff, DEFAULT_SIGNOFF, recipientName),
        galleryImages: (experience.galleryImageUrls ?? []).map((url, index) => ({
            url,
            alt: `Memory ${index + 1} with ${recipientName}`,
        })),
        // Stored as midnight UTC; only the calendar date matters. '' (not undefined) so a
        // template's sample date never stands in for a date the creator left out.
        togetherSince: experience.togetherSince ? experience.togetherSince.slice(0, 10) : '',
        quoteText: experience.quoteText || '',
        quoteAuthor: '',
        closingTitle: `A special moment made for ${recipientName}.`,
        copyright: [`Made with love for ${recipientName}.`],
    };
}

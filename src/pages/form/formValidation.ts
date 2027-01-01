import { MAX_LETTER_LINE_LENGTH } from '../../utils/letterPresets';
import { getOccasionConfig, isTemplateKeyForOccasion } from '../../occasions/occasionConfig';

export interface ExperienceFormValues {
    creatorName: string;
    occasion: string;
    milestone: string;
    /** Anniversaries: YYYY-MM-DD, or '' when left out. */
    togetherSince?: string;
    recipientName: string;
    recipientRelationship: string;
    heartfeltMessage: string;
    letterGreeting: string;
    letterSignoff: string;
    quoteText: string;
    templateKey: string;
    selectedColor: string;
    themeMode: string;
    heroImageFile: File | null;
    galleryImageFiles: File[];
    paymentProvider: string;
}

export type ExperienceFormErrors = Partial<Record<keyof ExperienceFormValues, string>>;

const MAX_NAME_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 10000;
const MAX_QUOTE_LENGTH = 1000;
const MAX_RELATIONSHIP_LENGTH = 120;
const MAX_MILESTONE_LENGTH = 60;
export const MAX_GALLERY_IMAGES = 6;
export const EARLIEST_TOGETHER_SINCE = '1900-01-01';

/** Today as YYYY-MM-DD on the creator's own calendar: the latest "together since" date. */
export function todayIsoDate(now: Date = new Date()): string {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
export const MAX_EXPERIENCE_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXPERIENCE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateExperienceImage(file: File): string | undefined {
    if (!ALLOWED_EXPERIENCE_IMAGE_TYPES.has(file.type)) {
        return 'Choose a JPEG, PNG, or WebP image.';
    }
    if (file.size === 0) {
        return 'Choose an image that is not empty.';
    }
    if (file.size > MAX_EXPERIENCE_IMAGE_BYTES) {
        return 'Choose an image smaller than 5 MB.';
    }
    return undefined;
}

export function validateExperienceFormStep(
    step: number,
    values: ExperienceFormValues
): ExperienceFormErrors {
    const errors: ExperienceFormErrors = {};

    if (step === 1) {
        const creatorName = values.creatorName.trim();
        if (!creatorName) {
            errors.creatorName = 'Enter your name.';
        } else if (creatorName.length < 2 || creatorName.length > MAX_NAME_LENGTH) {
            errors.creatorName = `Your name must be between 2 and ${MAX_NAME_LENGTH} characters.`;
        }

        if (!getOccasionConfig(values.occasion)) {
            errors.occasion = 'Select an occasion to continue.';
        }
    }

    if (step === 2) {
        const recipientName = values.recipientName.trim();
        if (!recipientName) {
            errors.recipientName = 'Enter the recipient’s name.';
        } else if (recipientName.length < 2 || recipientName.length > MAX_NAME_LENGTH) {
            errors.recipientName = `The recipient’s name must be between 2 and ${MAX_NAME_LENGTH} characters.`;
        }

        if (!values.heartfeltMessage.trim()) {
            errors.heartfeltMessage = 'Write a message for the recipient.';
        } else if (values.heartfeltMessage.length > MAX_MESSAGE_LENGTH) {
            errors.heartfeltMessage = `Your message must be no more than ${MAX_MESSAGE_LENGTH} characters.`;
        }

        if (values.letterGreeting.trim().length > MAX_LETTER_LINE_LENGTH) {
            errors.letterGreeting = `Use no more than ${MAX_LETTER_LINE_LENGTH} characters.`;
        }
        if (values.letterSignoff.trim().length > MAX_LETTER_LINE_LENGTH) {
            errors.letterSignoff = `Use no more than ${MAX_LETTER_LINE_LENGTH} characters.`;
        }

        if (values.milestone.trim().length > MAX_MILESTONE_LENGTH) {
            errors.milestone = `Use no more than ${MAX_MILESTONE_LENGTH} characters.`;
        }

        const togetherSince = values.togetherSince?.trim() ?? '';
        if (togetherSince) {
            const date = new Date(`${togetherSince}T00:00:00Z`);
            if (!/^\d{4}-\d{2}-\d{2}$/.test(togetherSince) || Number.isNaN(date.getTime())
                || date.toISOString().slice(0, 10) !== togetherSince || togetherSince < EARLIEST_TOGETHER_SINCE) {
                errors.togetherSince = 'Enter a valid date.';
            } else if (togetherSince > todayIsoDate()) {
                errors.togetherSince = 'Choose a date that is not in the future.';
            }
        }

        if (values.recipientRelationship.length > MAX_RELATIONSHIP_LENGTH) {
            errors.recipientRelationship = `Use no more than ${MAX_RELATIONSHIP_LENGTH} characters.`;
        }
    }

    if (step === 3) {
        if (!['purple', 'green', 'olive'].includes(values.selectedColor)) {
            errors.selectedColor = 'Choose a supported color palette.';
        }
        if (!['light', 'dark'].includes(values.themeMode)) {
            errors.themeMode = 'Choose a template theme.';
        }
        if (values.quoteText.length > MAX_QUOTE_LENGTH) {
            errors.quoteText = `The quote must be no more than ${MAX_QUOTE_LENGTH} characters.`;
        }
        if (!isTemplateKeyForOccasion(values.occasion, values.templateKey)) {
            const occasionLabel = getOccasionConfig(values.occasion)?.label.toLowerCase();
            const article = occasionLabel && /^[aeiou]/.test(occasionLabel) ? 'an' : 'a';
            errors.templateKey = `Preview and select ${article} ${occasionLabel ? `${occasionLabel} ` : ''}template to continue.`;
        }
        if (values.heroImageFile) {
            const imageError = validateExperienceImage(values.heroImageFile);
            if (imageError) errors.heroImageFile = imageError;
        }
        if (values.galleryImageFiles.length > MAX_GALLERY_IMAGES) {
            errors.galleryImageFiles = `Add no more than ${MAX_GALLERY_IMAGES} memory photos.`;
        } else {
            const galleryError = values.galleryImageFiles.map(validateExperienceImage).find(Boolean);
            if (galleryError) errors.galleryImageFiles = galleryError;
        }
    }

    if (step === 4) {
        if (!['momo', 'telecel', 'card'].includes(values.paymentProvider)) {
            errors.paymentProvider = 'Select a payment provider.';
        }
    }

    return errors;
}

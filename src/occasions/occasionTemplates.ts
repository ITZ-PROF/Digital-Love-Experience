import { BIRTHDAY_TEMPLATES, BirthdayTemplateOption } from '../components/templates/birthdayTemplates';
import { CHRISTMAS_TEMPLATES } from '../components/templates/christmas/christmasTemplates';
import { ANNIVERSARY_TEMPLATES } from '../components/templates/anniversary/anniversaryTemplates';

/** The templates for each occasion in occasionConfig.ts, in the order the builder shows them. */
const TEMPLATES_BY_OCCASION: Record<string, BirthdayTemplateOption[]> = {
    birthday: BIRTHDAY_TEMPLATES,
    christmas: CHRISTMAS_TEMPLATES,
    anniversary: ANNIVERSARY_TEMPLATES,
};

export function getOccasionTemplates(occasion: string | null | undefined): BirthdayTemplateOption[] {
    return TEMPLATES_BY_OCCASION[(occasion ?? '').toLowerCase()] ?? [];
}

/** The experience's template, only when it belongs to the experience's occasion. */
export function getOccasionTemplate(
    occasion: string | null | undefined,
    templateKey: string | null | undefined
): BirthdayTemplateOption | undefined {
    return getOccasionTemplates(occasion).find((template) => template.id === templateKey);
}

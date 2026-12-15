/**
 * Birthday template keys, kept apart from the components so validation can use them without
 * loading every template. Must match `templateKey` in backend/src/utils/experienceValidation.js.
 */
export const BIRTHDAY_TEMPLATE_KEYS = [
  'birthday-template-1',
  'birthday-elegant',
  'birthday-romantic',
  'birthday-memory-book',
] as const;

export type BirthdayTemplateKey = typeof BIRTHDAY_TEMPLATE_KEYS[number];

export const DEFAULT_BIRTHDAY_TEMPLATE_KEY: BirthdayTemplateKey = 'birthday-template-1';

export function isBirthdayTemplateKey(templateKey: string | null | undefined): templateKey is BirthdayTemplateKey {
  return (BIRTHDAY_TEMPLATE_KEYS as readonly string[]).includes(templateKey ?? '');
}

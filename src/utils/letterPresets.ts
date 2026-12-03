/** Letter openings/closings creators can pick from. "{name}" becomes the recipient's name. */
export const GREETING_PRESETS = [
    'Dear {name},',
    'My dearest {name},',
    'To my favourite person, {name},',
    'Hey {name},',
    'Happy birthday, {name}!',
] as const;

export const SIGNOFF_PRESETS = [
    'With love,',
    'With all my love,',
    'Forever yours,',
    'Always and forever,',
    'Your biggest fan,',
    'Cheers to you,',
] as const;

export const DEFAULT_GREETING = GREETING_PRESETS[0];
export const DEFAULT_SIGNOFF = SIGNOFF_PRESETS[0];
export const MAX_LETTER_LINE_LENGTH = 80;

/** Fills in the recipient's name; an empty value falls back to the default line. */
export function formatLetterLine(text: string | null | undefined, fallback: string, recipientName: string): string {
    const line = text?.trim() || fallback;
    return line.replace(/\{name\}/g, recipientName);
}

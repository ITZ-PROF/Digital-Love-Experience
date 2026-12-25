/**
 * Background music and sound effects. Creators only choose yes/no; the track is picked here
 * from the occasion. Every file is CC0 (public domain): free for commercial use, no credit
 * required. Sources are listed in src/assets/audio/CREDITS.md.
 */
import birthdayLoop from '../assets/audio/birthday-joyfully-loop.mp3';
import giftOpenSound from '../assets/audio/gift-open.wav';

export interface OccasionTrack {
    src: string;
    title: string;
    artist: string;
}

const TRACKS_BY_OCCASION: Record<string, OccasionTrack> = {
    birthday: { src: birthdayLoop, title: 'Joyfully', artist: 'MintoDog' },
};

/** Short jingle played as the gift box opens. */
export const GIFT_OPEN_SOUND = giftOpenSound;

export function getOccasionTrack(occasion: string | null | undefined): OccasionTrack | undefined {
    return occasion ? TRACKS_BY_OCCASION[occasion.toLowerCase()] : undefined;
}

/** What the form stores: the occasion when music is on, '' when it's off or the occasion has no track. */
export const toMusicKey = (addMusic: boolean, occasion: string) => (
    addMusic && getOccasionTrack(occasion) ? occasion : ''
);

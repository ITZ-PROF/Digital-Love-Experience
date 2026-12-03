import { useCallback, useEffect, useRef, useState } from 'react';
import { GIFT_OPEN_SOUND, getOccasionTrack } from '../../../utils/occasionMusic';

export type MusicState = 'off' | 'playing' | 'muted';

/** Lets the gift-opening jingle play before the music comes in. */
export const MUSIC_START_DELAY_MS = 2200;
const MUSIC_VOLUME = 0.55;

/**
 * Background music for an experience. `start` must run inside the recipient's tap: phones only
 * allow audio that begins from a gesture, so the track starts there (muted) and is unmuted a
 * moment later, once the gift-opening jingle has played.
 */
export function useBackgroundMusic(enabled: boolean, occasion: string | null | undefined) {
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [state, setState] = useState<MusicState>('off');
  const track = enabled ? getOccasionTrack(occasion) : undefined;

  /**
   * `withGiftSound`: the reveal's tap plays the gift-opening jingle and brings the music in
   * after it. Without it (previews, the creator's own view) the music simply starts.
   */
  const start = useCallback(({ withGiftSound = true }: { withGiftSound?: boolean } = {}) => {
    if (!track || typeof Audio === 'undefined') return;

    if (withGiftSound) {
      const jingle = new Audio(GIFT_OPEN_SOUND);
      jingle.volume = 0.8;
      jingle.play().catch(() => undefined);
    }

    const music = musicRef.current ?? new Audio(track.src);
    musicRef.current = music;
    music.loop = true;
    music.volume = MUSIC_VOLUME;
    music.muted = withGiftSound;
    music.play()
      .then(() => {
        setState('playing');
        if (!withGiftSound) return;
        timerRef.current = window.setTimeout(() => {
          music.currentTime = 0;
          music.muted = false;
        }, MUSIC_START_DELAY_MS);
      })
      .catch(() => setState('off'));
  }, [track]);

  const toggleMuted = useCallback(() => {
    setState((current) => {
      if (current === 'off' || !musicRef.current) return current;
      const next = current === 'playing' ? 'muted' : 'playing';
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      musicRef.current.muted = next === 'muted';
      if (next === 'playing') musicRef.current.play().catch(() => undefined);
      return next;
    });
  }, []);

  // Pause in a background tab; resume on return unless the visitor muted it.
  useEffect(() => {
    if (state === 'off') return undefined;
    const handleVisibility = () => {
      const music = musicRef.current;
      if (!music) return;
      if (document.hidden) music.pause();
      else if (state === 'playing') music.play().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [state]);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    musicRef.current?.pause();
    musicRef.current = null;
  }, []);

  return { hasMusic: Boolean(track), state, start, toggleMuted };
}

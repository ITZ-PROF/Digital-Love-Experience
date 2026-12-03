import { useCallback, useEffect, useRef, useState } from 'react';
import { findTune } from '../../../utils/birthdayTunes';
import { TunePlayer } from '../../../utils/tunePlayer';

export type MusicState = 'off' | 'playing' | 'muted';

/** Background music for a shared experience: start it from a tap, then mute/unmute. */
export function useBackgroundMusic(musicKey: string | null | undefined) {
  const playerRef = useRef<TunePlayer | null>(null);
  const [state, setState] = useState<MusicState>('off');
  const tune = findTune(musicKey);

  const start = useCallback(() => {
    if (!tune) return;
    playerRef.current ??= new TunePlayer();
    if (playerRef.current.play(tune)) setState('playing');
  }, [tune]);

  const toggleMuted = useCallback(() => {
    setState((current) => {
      if (current === 'off') return current;
      const next = current === 'playing' ? 'muted' : 'playing';
      playerRef.current?.setMuted(next === 'muted');
      return next;
    });
  }, []);

  // Go quiet while the tab is in the background; restore the visitor's choice on return.
  useEffect(() => {
    if (state === 'off') return undefined;
    const handleVisibility = () => playerRef.current?.setMuted(document.hidden || state === 'muted');
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [state]);

  useEffect(() => () => playerRef.current?.stop(), []);

  return { hasMusic: Boolean(tune), state, start, toggleMuted };
}

import { MusicState } from './useBackgroundMusic';

interface MusicToggleProps {
  state: MusicState;
  onToggle: () => void;
}

/** Floating mute/unmute button shown once the background music has started. */
export default function MusicToggle({ state, onToggle }: MusicToggleProps) {
  if (state === 'off') return null;
  const isMuted = state === 'muted';

  return (
    <button
      type="button"
      className={`music-toggle ${isMuted ? 'is-muted' : ''}`}
      onClick={onToggle}
      aria-label={isMuted ? 'Play music' : 'Mute music'}
      aria-pressed={!isMuted}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M9 18V5l11-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="17" cy="16" r="3" />
        {isMuted && <path d="M3 3l18 18" />}
      </svg>
      <span className="music-toggle-bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}

import { MusicState } from './useBackgroundMusic';
import './musicToggle.css';

interface MusicToggleProps {
  state: MusicState;
  onToggle: () => void;
  /**
   * Where there's no "Make A Wish" tap to start the music (previews, the creator's own view),
   * this shows a "Play music" button while the music is off. Browsers need a tap to start audio.
   */
  onStart?: () => void;
  /** Palette class (e.g. "experience-color-green") so the button matches the gift. */
  className?: string;
}

/** Floating music button: play (when offered), then mute/unmute. */
export default function MusicToggle({ state, onToggle, onStart, className = '' }: MusicToggleProps) {
  if (state === 'off' && !onStart) return null;
  const isOff = state === 'off';
  const isMuted = state === 'muted';
  const label = isOff ? 'Play music' : isMuted ? 'Play music' : 'Mute music';

  return (
    <button
      type="button"
      className={`music-toggle ${className} ${isMuted || isOff ? 'is-muted' : ''} ${isOff ? 'is-off' : ''}`.replace(/\s+/g, ' ').trim()}
      onClick={isOff ? onStart : onToggle}
      aria-label={label}
      aria-pressed={isOff ? undefined : !isMuted}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M9 18V5l11-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="17" cy="16" r="3" />
        {isMuted && <path d="M3 3l18 18" />}
      </svg>
      {isOff ? (
        <span className="music-toggle-text">Play music</span>
      ) : (
        <span className="music-toggle-bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      )}
    </button>
  );
}

import { useEffect, useRef, useState } from 'react';
import { TuneKey, TUNES } from '../../utils/birthdayTunes';
import { isAudioSupported, TunePlayer } from '../../utils/tunePlayer';

interface MusicPickerProps {
  /** Selected tune key, or '' for no music. */
  value: string;
  onChange: (value: string) => void;
}

const OPTIONS: { key: TuneKey | ''; name: string; description: string }[] = [
  ...TUNES.map(({ key, name, description }) => ({ key, name, description })),
  { key: '', name: 'No music', description: 'The experience stays quiet' },
];

/** Choose the background tune; each option can be previewed before choosing it. */
export default function MusicPicker({ value, onChange }: MusicPickerProps) {
  const playerRef = useRef<TunePlayer | null>(null);
  const [previewing, setPreviewing] = useState<TuneKey | null>(null);
  const canPreview = isAudioSupported();

  useEffect(() => () => playerRef.current?.stop(), []);

  const togglePreview = (key: TuneKey) => {
    playerRef.current ??= new TunePlayer();
    if (previewing === key) {
      playerRef.current.stop();
      setPreviewing(null);
      return;
    }
    const tune = TUNES.find((item) => item.key === key);
    if (tune && playerRef.current.play(tune)) setPreviewing(key);
  };

  return (
    <fieldset className="music-picker">
      <legend className="color-palette-label">Background music</legend>
      <p className="music-picker-hint">Starts when your recipient opens the present. All tunes are original or public domain.</p>
      <div className="music-options">
        {OPTIONS.map((option) => {
          const isSelected = value === option.key;
          const isPreviewing = option.key !== '' && previewing === option.key;
          return (
            <div key={option.key || 'none'} className={`music-option ${isSelected ? 'is-selected' : ''}`}>
              <label className="radio-option music-option-choice">
                <input
                  type="radio"
                  name="musicKey"
                  value={option.key}
                  checked={isSelected}
                  onChange={() => onChange(option.key)}
                />
                <span className="custom-radio-circle" aria-hidden="true" />
                <span className="music-option-text">
                  <span className="music-option-name">{option.name}</span>
                  <span className="music-option-description">{option.description}</span>
                </span>
              </label>
              {option.key !== '' && canPreview && (
                <button
                  type="button"
                  className="music-option-preview"
                  aria-label={`${isPreviewing ? 'Stop' : 'Play'} preview of ${option.name}`}
                  aria-pressed={isPreviewing}
                  onClick={() => togglePreview(option.key as TuneKey)}
                >
                  {isPreviewing ? '■ Stop' : '▶ Play'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

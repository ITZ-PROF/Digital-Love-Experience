import { useId, useState } from 'react';
import InputField from '../../components/inputfield/input';
import { formatLetterLine, MAX_LETTER_LINE_LENGTH } from '../../utils/letterPresets';

const CUSTOM_OPTION = '__custom__';

interface LetterLinePickerProps {
  label: string;
  customLabel: string;
  presets: readonly string[];
  /** Stored text: a preset (may contain "{name}") or the creator's own words. */
  value: string;
  recipientName: string;
  error?: string;
  onChange: (value: string) => void;
}

/** Dropdown of preset letter lines, plus "Write my own…" which reveals a text field. */
export default function LetterLinePicker({
  label,
  customLabel,
  presets,
  value,
  recipientName,
  error,
  onChange,
}: LetterLinePickerProps) {
  const selectId = useId();
  const [isCustom, setIsCustom] = useState(() => Boolean(value) && !presets.includes(value));
  const displayName = recipientName.trim() || 'them';
  const selectedValue = isCustom ? CUSTOM_OPTION : value || presets[0];

  return (
    <div className="letter-line-picker">
      <div className="dropdown-select-container">
        <select
          id={selectId}
          className="custom-select-element has-value"
          value={selectedValue}
          onChange={(event) => {
            if (event.target.value === CUSTOM_OPTION) {
              setIsCustom(true);
              onChange('');
              return;
            }
            setIsCustom(false);
            onChange(event.target.value);
          }}
        >
          {presets.map((preset) => (
            <option key={preset} value={preset}>
              {formatLetterLine(preset, preset, displayName)}
            </option>
          ))}
          <option value={CUSTOM_OPTION}>Write my own…</option>
        </select>
        <label className="select-floating-label" htmlFor={selectId}>{label}</label>
        <div className="select-arrow-icon">&#x25BC;</div>
      </div>
      {isCustom && (
        <InputField
          label={customLabel}
          multiline={false}
          value={value}
          maxLength={MAX_LETTER_LINE_LENGTH}
          error={error}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {!isCustom && error && <span className="form-field-error" role="alert">{error}</span>}
    </div>
  );
}

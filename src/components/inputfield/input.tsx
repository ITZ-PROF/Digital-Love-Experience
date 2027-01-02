import React, { useId, useState } from 'react';
import './input.css';


interface inputProps {
    label : string;
    multiline: boolean;
    rows?: number;
    value?: string;
    onChange?: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    type?: React.HTMLInputTypeAttribute;
    autoComplete?: string;
    error?: string;
    required?: boolean;
    maxLength?: number;
    /** Date fields: the earliest and latest date allowed (YYYY-MM-DD). */
    min?: string;
    max?: string;
    /** Shown but not editable, e.g. a detail that can't change any more. */
    disabled?: boolean;
}


const InputField = ({
  label,
  multiline,
  rows = 4,
  value,
  onChange,
  type = 'text',
  autoComplete,
  error,
  required = false,
  maxLength,
  min,
  max,
  disabled = false,
}: inputProps) => {
  const fieldId = useId();
  const errorId = `${fieldId}-error`;
  const [isFocused, setIsFocused] = useState(false);
  const [internalValue, setInternalValue] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const handleFocus = () => setIsFocused(true);
  const handleBlur = () => setIsFocused(false);
  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (value === undefined) setInternalValue(event.target.value);
    onChange?.(event);
  };

  // Determine if the label should float to the top
  const currentValue = value ?? internalValue;
  // A date field always shows its own dd/mm/yyyy placeholder, so its label stays above it.
  const isFloating = isFocused || currentValue.length > 0 || type === 'date';

  return (
    <div className={`input-container ${multiline ? 'multiline' : ''} ${error ? 'has-error' : ''} ${type === 'password' ? 'has-password-toggle' : ''} ${disabled ? 'is-disabled' : ''}`}>
      {multiline ? (
        <textarea
          id={fieldId}
          className="custom-field"
          value={currentValue}
          required={required}
          maxLength={maxLength}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          rows={rows}
        />
      ) : (
        <input
          id={fieldId}
          type={type === 'password' && isPasswordVisible ? 'text' : type}
          className={`custom-field ${type === 'password' ? 'password-field' : ''}`}
          value={currentValue}
          required={required}
          maxLength={maxLength}
          min={min}
          max={max}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          autoComplete={autoComplete}
        />
      )}
      {!multiline && type === 'password' && (
        <button
          type="button"
          className="password-visibility-toggle"
          onClick={() => setIsPasswordVisible((visible) => !visible)}
          aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
          aria-pressed={isPasswordVisible}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {isPasswordVisible ? (
              <>
                <path d="M3 3l18 18" />
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.2 0 8.7 4.7 9.5 6-.3.5-1.2 1.8-2.8 3.2" />
                <path d="M6.2 6.2C3.9 7.7 2.6 9.7 2.5 11c.2.4 3.7 8 9.5 8 1.2 0 2.3-.3 3.3-.8" />
              </>
            ) : (
              <>
                <path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      )}
      
      <label htmlFor={fieldId} className={`custom-label ${isFloating ? 'floating' : ''}`}>
        {label}
      </label>
      {error && <span id={errorId} className="input-error" role="alert">{error}</span>}
    </div>
  );
};

export default InputField;

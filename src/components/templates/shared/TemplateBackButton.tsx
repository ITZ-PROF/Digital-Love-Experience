import { useNavigate } from 'react-router-dom';

interface TemplateBackButtonProps {
  onBack?: () => void;
}

/** "← Back" in the top corner of a template; goes home unless the page supplies its own handler. */
export default function TemplateBackButton({ onBack }: TemplateBackButtonProps) {
  const navigate = useNavigate();
  return (
    <button
      className="hero-back-button"
      type="button"
      onClick={() => (onBack ? onBack() : navigate('/'))}
    >
      <span aria-hidden="true">←</span> Back
    </button>
  );
}

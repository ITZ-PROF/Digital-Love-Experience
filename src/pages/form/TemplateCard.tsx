import { BirthdayTemplateOption } from '../../components/templates/birthdayTemplates';

interface TemplateCardProps {
  template: BirthdayTemplateOption;
  selected: boolean;
  onPreview: (templateId: string) => void;
}

/** A template in the picker: thumbnail (opens the full preview), name, description and status. */
export default function TemplateCard({ template, selected, onPreview }: TemplateCardProps) {
  return (
    <article className={`template-option ${selected ? 'selected' : ''}`.trim()}>
      <button
        type="button"
        className="template-snapshot"
        onClick={() => onPreview(template.id)}
        aria-label={`View the full ${template.name} template before selecting it`}
      >
        <img src={template.thumbnail} alt="" />
        <span>Preview template</span>
      </button>
      <div className="template-option-details">
        <h3>{template.name}</h3>
        <p>{template.description}</p>
        <span className="template-selection-status" aria-live="polite">
          {selected ? 'Selected' : 'Preview to select'}
        </span>
      </div>
    </article>
  );
}

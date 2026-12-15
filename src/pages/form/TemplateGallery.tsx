import { BirthdayTemplateOption } from '../../components/templates/birthdayTemplates';
import TemplateCard from './TemplateCard';

interface TemplateGalleryProps {
  /** Display name of the selected occasion, e.g. "Birthday"; empty when none is chosen yet. */
  occasionLabel: string;
  templates: BirthdayTemplateOption[];
  selectedTemplateKey: string;
  onPreview: (templateId: string) => void;
  onBack: () => void;
}

/** Every template for the creator's occasion, opened from "View more templates" on step 3. */
export default function TemplateGallery({
  occasionLabel,
  templates,
  selectedTemplateKey,
  onPreview,
  onBack,
}: TemplateGalleryProps) {
  return (
    <main className="template-gallery-page" aria-labelledby="template-gallery-title">
      <header className="template-gallery-header">
        <button type="button" className="template-gallery-back" onClick={onBack}>
          <span aria-hidden="true">←</span> Back to your experience
        </button>
        {templates.length > 0 && (
          <p className="template-gallery-count">
            {templates.length} {templates.length === 1 ? 'template' : 'templates'}
          </p>
        )}
        <h1 id="template-gallery-title">
          {occasionLabel ? `${occasionLabel} templates` : 'Templates'}
        </h1>
        <p className="template-gallery-intro">
          Preview any template with your colours and photos, then choose the one that fits.
        </p>
      </header>

      {templates.length > 0 ? (
        <div className="template-cards-grid template-gallery-grid">
          {templates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              selected={selectedTemplateKey === template.id}
              onPreview={onPreview}
            />
          ))}
        </div>
      ) : (
        <p className="template-empty-state">
          Choose an occasion in your experience first to see its templates.
        </p>
      )}
    </main>
  );
}

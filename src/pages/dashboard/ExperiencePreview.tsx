import { useNavigate, useParams } from 'react-router-dom';
import { getBirthdayTemplate } from '../../components/templates/birthdayTemplates';
import LoadingPage from '../../components/loadingpage/loader';
import { useExperience } from '../../hooks/use-experiences';
import { getApiErrorMessage } from '../../utils/apiError';
import { toBirthdayTemplateData } from '../../utils/experienceTemplateData';
import './dashboard.css';

function getLoadError(error: unknown): string {
    return getApiErrorMessage(error, 'We could not load this draft. Please try again.');
}

export default function ExperiencePreview() {
    const { id = '' } = useParams();
    const navigate = useNavigate();
    const { data: experience, isPending, error, refetch } = useExperience(id);

    if (isPending) return <LoadingPage />;

    if (error || !experience) {
        return (
            <main className="dashboard-page">
                <section className="dashboard-preview-error" role="alert">
                    <h1>We could not open this draft</h1>
                    <p>{error ? getLoadError(error) : 'This experience could not be found.'}</p>
                    <div className="dashboard-preview-actions">
                        <button type="button" className="dashboard-create button-primary" onClick={() => refetch()}>
                            Try again
                        </button>
                        <button type="button" className="dashboard-preview-back" onClick={() => navigate('/dashboard')}>
                            Back to your experiences
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    if (!['DRAFT', 'PENDING_PAYMENT', 'EXPIRED'].includes(experience.status)) {
        return (
            <main className="dashboard-page">
                <section className="dashboard-preview-error" role="status">
                    <h1>This experience cannot be previewed</h1>
                    <p>Only saved drafts, pending-payment, and expired experiences can be previewed here.</p>
                    <button type="button" className="dashboard-preview-back" onClick={() => navigate('/dashboard')}>
                        Back to your experiences
                    </button>
                </section>
            </main>
        );
    }

    const template = experience.occasion === 'birthday' ? getBirthdayTemplate(experience.templateKey) : undefined;
    if (!template) {
        return (
            <main className="dashboard-page">
                <section className="dashboard-preview-error" role="status">
                    <h1>This template is not available</h1>
                    <p>The selected template cannot be previewed. Return to your experiences and contact support if this continues.</p>
                    <button type="button" className="dashboard-preview-back" onClick={() => navigate('/dashboard')}>
                        Back to your experiences
                    </button>
                </section>
            </main>
        );
    }

    const themeClass = `experience-color-${experience.selectedColor} experience-theme-${experience.themeMode}`;

    const Template = template.component;
    return (
        <Template
            className={themeClass}
            data={toBirthdayTemplateData(experience)}
            showCreateCta={false}
            onBack={() => navigate('/dashboard')}
        />
    );
}

import { useNavigate, useParams } from 'react-router-dom';
import { getOccasionTemplate } from '../../occasions/occasionTemplates';
import BirthdayReveal from '../../components/templates/birthdaytemplate1/BirthdayReveal';
import RecipientReply from '../../components/templates/birthdaytemplate1/RecipientReply';
import MusicToggle from '../../components/templates/birthdaytemplate1/MusicToggle';
import { useBackgroundMusic } from '../../components/templates/birthdaytemplate1/useBackgroundMusic';
import LoadingPage from '../../components/loadingpage/loader';
import { useSharedExperience } from '../../hooks/use-experiences';
import { getApiErrorMessage } from '../../utils/apiError';
import { toBirthdayTemplateData } from '../../utils/experienceTemplateData';
import '../dashboard/dashboard.css';

function getLoadError(error: unknown): string {
    return getApiErrorMessage(error, 'We could not load this experience. Please try again.');
}

export default function SharedExperiencePage() {
    const { token = '' } = useParams();
    const navigate = useNavigate();
    const { data: experience, isPending, error, refetch } = useSharedExperience(token);
    const music = useBackgroundMusic(Boolean(experience?.musicKey), experience?.occasion);

    const template = getOccasionTemplate(experience?.occasion, experience?.templateKey);

    if (isPending) return <LoadingPage />;

    if (error || !experience || !template) {
        return (
            <main className="dashboard-page">
                <section className="dashboard-preview-error" role="alert">
                    <h1>This experience is unavailable</h1>
                    <p>{error ? getLoadError(error) : 'This shared experience could not be found.'}</p>
                    <div className="dashboard-preview-actions">
                        {error && (
                            <button type="button" className="dashboard-create button-primary" onClick={() => refetch()}>
                                Try again
                            </button>
                        )}
                        <button type="button" className="dashboard-preview-back" onClick={() => navigate('/')}>
                            Visit Digital Love Experience
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    const themeClass = `experience-color-${experience.selectedColor} experience-theme-${experience.themeMode}`;

    const Template = template.component;
    const experiencePage = (
            <Template
                className={themeClass}
                data={{
                    ...toBirthdayTemplateData(experience),
                    // Recipients are the people most likely to want to make one next.
                    closingKicker: 'Touched by this?',
                    closingTitle: 'Make one for someone you love.',
                    buttonLabel: 'Create your own experience',
                }}
                onCreateExperience={() => navigate('/')}
                showBackButton={false}
                afterQuote={(
                    <RecipientReply
                        token={token}
                        senderName={experience.creatorName || 'them'}
                        reply={experience.recipientReply}
                    />
                )}
            />
    );

    // The "Make A Wish" reveal is for the recipient only. When the creator checks their own
    // link they go straight to the page, with a "Play music" button instead of the tap.
    if (experience.viewerIsCreator) {
        return (
            <>
                {experiencePage}
                {music.hasMusic && (
                    <MusicToggle
                        className={themeClass}
                        state={music.state}
                        onToggle={music.toggleMuted}
                        onStart={() => music.start({ withGiftSound: false })}
                    />
                )}
            </>
        );
    }

    return (
        <BirthdayReveal
            className={themeClass}
            occasion={experience.occasion}
            recipientName={experience.recipientName}
            onOpen={() => music.start()}
        >
            {experiencePage}
            <MusicToggle className={themeClass} state={music.state} onToggle={music.toggleMuted} />
        </BirthdayReveal>
    );
}

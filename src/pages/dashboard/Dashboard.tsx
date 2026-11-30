import axios from 'axios';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import LoadingPage from '../../components/loadingpage/loader';
import logo from '../../assets/logo.svg';
import {
  Experience,
  initializeExperiencePayment,
  listExperienceDrafts,
  savePendingPaystackContext,
} from '../../services/experience.service';
import { useAuth } from '../../stores/authstore';
import './dashboard.css';
import { useLogout } from '../../hooks/use-auth';

function ExperienceCard({ experience }: { experience: Experience }) {
  const [paymentError, setPaymentError] = useState('');
  const [isStartingPayment, setIsStartingPayment] = useState(false);
  const occasion = experience.occasion
    ? experience.occasion.charAt(0).toUpperCase() + experience.occasion.slice(1)
    : 'Special moment';

  const handleStartPayment = async () => {
    if (!experience.paymentProvider) {
      setPaymentError('This draft has no saved payment method. Create a new experience to continue.');
      return;
    }

    setPaymentError('');
    setIsStartingPayment(true);
    try {
      const checkout = await initializeExperiencePayment(experience.id);
      savePendingPaystackContext(experience.id, checkout.reference);
      window.location.assign(checkout.authorizationUrl);
    } catch (error) {
      setPaymentError(getLoadError(error));
    } finally {
      setIsStartingPayment(false);
    }
  };

  return (
    <article
      className={`experience-card experience-card-${experience.selectedColor} experience-card-${experience.themeMode}`}
    >
      <div className="experience-card-cover">
        {experience.heroImageUrl ? (
          <img
            src={experience.heroImageUrl}
            alt={`${occasion} experience for ${experience.recipientName || 'someone special'}`}
          />
        ) : (
          <div className="experience-card-cover-placeholder" aria-hidden="true">
            <span className="experience-card-heart">♥</span>
            <span className="experience-card-cover-label">{occasion}</span>
          </div>
        )}
      </div>
      <div className="experience-card-content">
        <div className="experience-card-meta">
          <span className={`experience-card-status experience-card-status-${experience.status.toLowerCase()}`}>
            {experience.status === 'ACTIVE'
              ? 'Published'
              : experience.status === 'PENDING_PAYMENT'
                ? 'Pending payment'
                : experience.status === 'EXPIRED' ? 'Expired' : 'Draft'}
          </span>
          <time className="experience-card-date" dateTime={experience.createdAt}>
            Created {new Date(experience.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </time>
        </div>
        <h2 className="experience-card-title">{occasion}</h2>
        <p className="experience-card-recipient">For {experience.recipientName || 'Someone special'}</p>
        <p className="experience-card-message">
          {experience.heartfeltMessage || 'A personal message, made with love.'}
        </p>
      </div>
      <div className="experience-card-actions">
        {experience.status === 'ACTIVE' ? (
          experience.isPaymentSimulated ? (
            <span className="experience-card-action-note">Awaiting real payment</span>
          ) : experience.shareToken ? (
            <Link className="dashboard-action-button button-primary" to={`/share/${encodeURIComponent(experience.shareToken)}`}>
              Open experience
            </Link>
          ) : (
            <span className="experience-card-action-note">Published experience</span>
          )
        ) : ['DRAFT', 'PENDING_PAYMENT'].includes(experience.status) ? (
          <>
            <Link className="experience-card-preview" to={`/experiences/${encodeURIComponent(experience.id)}/preview`}>
              Preview
            </Link>
            <button
              type="button"
              className="experience-card-preview experience-card-pay"
              onClick={() => void handleStartPayment()}
              disabled={isStartingPayment}
            >
              {isStartingPayment
                ? 'Starting checkout...'
                : experience.status === 'PENDING_PAYMENT' ? 'Continue checkout' : 'Pay with Paystack'}
            </button>
            {paymentError && <p className="experience-card-payment-error" role="alert">{paymentError}</p>}
          </>
        ) : (
          <span className="experience-card-action-note">This experience has expired</span>
        )}
      </div>
    </article>
  );
}

function getLoadError(error: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message;
  }
  return 'We could not load your experiences. Please try again.';
}

export default function Dashboard() {
  const user = useAuth((state) => state.user);
  const navigate = useNavigate();
  const { data: experiences = [], isPending, error, refetch } = useQuery({
    queryKey: ['experiences', user?.id],
    queryFn: listExperienceDrafts,
    enabled: Boolean(user?.id),
  });
  const [logoutError, setLogoutError] = useState('');
  const { mutateAsync, isPending: isLoggingOut } = useLogout();

  const handleLogout = async () => {
    setLogoutError('');
    try {
      await mutateAsync();
      navigate('/');
    } catch (logoutFailure) {
      console.error('Unable to log out:', logoutFailure);
      setLogoutError('We could not log you out. Please try again.');
    }
  };

  const handleBack = () => navigate(-1);

  if (isPending) return <LoadingPage />;

  return (
    <div className="dashboard-page">
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-inner">
          <div className="dashboard-topbar-brand-actions">
            <button type="button" className="dashboard-back" onClick={handleBack} aria-label="Go back">
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
            <Link to="/" className="dashboard-brand" aria-label="Digital Love Experience home">
              <img src={logo} alt="" />
              <span>DLE</span>
            </Link>
          </div>
          <nav className="dashboard-nav" aria-label="Dashboard navigation">
            <button
              type="button"
              className="dashboard-logout dashboard-action-button button-primary"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Logging out...' : 'Log out'}
            </button>
          </nav>
        </div>
      </header>
      <main className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-heading">
            <h1>My Experiences</h1>
            <p className="dashboard-intro">
              Manage and preview all the moments you’ve created.
            </p>
          </div>
          <button
            type="button"
            className="dashboard-create button-primary"
            onClick={() => navigate('/form')}
          >
            Create New Experience
          </button>
        </header>

        {logoutError && <p role="alert">{logoutError}</p>}

        {error ? (
          <section className="dashboard-error" role="alert">
            <h2>We could not load your experiences</h2>
            <p>{getLoadError(error)}</p>
            <button type="button" className="dashboard-create button-primary" onClick={() => refetch()}>
              Try again
            </button>
          </section>
        ) : experiences.length > 0 ? (
          <section aria-label="Your created experiences">
            <div className="dashboard-gallery">
              {experiences.map((experience) => (
                <ExperienceCard key={experience.id} experience={experience} />
              ))}
            </div>
          </section>
        ) : (
          <section className="dashboard-empty" aria-labelledby="dashboard-empty-title">
            <div className="dashboard-empty-heart" aria-hidden="true">♥</div>
            <h2 id="dashboard-empty-title">Your gallery is waiting</h2>
            <p>
              Create a thoughtful experience for someone special and it’ll show up here.
            </p>
            <button
              type="button"
              className="dashboard-create button-primary"
              onClick={() => navigate('/form')}
            >
              Create an experience
            </button>
          </section>
        )}
      </main>
    </div>
  );
}

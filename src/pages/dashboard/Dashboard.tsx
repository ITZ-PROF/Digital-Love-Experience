import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import LoadingPage from '../../components/loadingpage/loader';
import logo from '../../assets/logo.svg';
import { Experience } from '../../services/experience.service';
import { useAuth } from '../../stores/authstore';
import './dashboard.css';
import { useLogout } from '../../hooks/use-auth';
import { useDeleteExperience, useExperiences, useStartExperiencePayment } from '../../hooks/use-experiences';
import { getApiErrorMessage } from '../../utils/apiError';

interface ExperienceCardProps {
  experience: Experience;
}

const EXPIRY_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
};

function formatExpiryLabel(experience: Experience, expiresAt: Date | null): string {
  if (experience.status === 'EXPIRED') {
    return expiresAt
      ? `Expired ${expiresAt.toLocaleString(undefined, EXPIRY_FORMAT_OPTIONS)}`
      : 'Expired';
  }

  if (expiresAt) {
    const formatted = expiresAt.toLocaleString(undefined, EXPIRY_FORMAT_OPTIONS);
    const remainingMs = expiresAt.getTime() - Date.now();
    if (remainingMs <= 0) {
      return `Expired ${formatted}`;
    }
    if (remainingMs < 24 * 60 * 60 * 1000) {
      const hours = Math.max(1, Math.ceil(remainingMs / 3600000));
      return `Expires ${formatted} (${hours} ${hours === 1 ? 'hour' : 'hours'} remaining)`;
    }
    const days = Math.ceil(remainingMs / 86400000);
    return `Expires ${formatted} (${days} ${days === 1 ? 'day' : 'days'} remaining)`;
  }

  return experience.status === 'ACTIVE'
    ? '15-day access'
    : 'Lasts 15 days after payment';
}

function getCreatorInitials(fullName?: string): string {
  if (!fullName) return 'DL';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ExperienceCard({ experience }: ExperienceCardProps) {
  const [actionError, setActionError] = useState('');
  const { mutate: startPayment, isPending: isStartingPayment } = useStartExperiencePayment();
  const { mutate: removeExperience, isPending: isDeleting } = useDeleteExperience();
  const [cardMessage, setCardMessage] = useState('');
  const [shareFallbackUrl, setShareFallbackUrl] = useState('');
  const occasion = experience.occasion
    ? experience.occasion.charAt(0).toUpperCase() + experience.occasion.slice(1)
    : 'Special moment';
  const expiresAt = experience.expiresAt ? new Date(experience.expiresAt) : null;
  const expiryLabel = formatExpiryLabel(experience, expiresAt);
  const isExpiredDisplay = experience.status === 'EXPIRED'
    || Boolean(expiresAt && expiresAt.getTime() <= Date.now());
  const isBusy = isStartingPayment || isDeleting;

  const handleStartPayment = () => {
    if (!experience.paymentProvider) {
      setActionError('This draft has no saved payment method. Create a new experience to continue.');
      return;
    }

    setActionError('');
    setCardMessage('');
    startPayment(experience.id, {
      onError: (error) => setActionError(getLoadError(error)),
    });
  };

  const handleShare = async () => {
    if (!experience.shareToken) return;
    const url = `${window.location.origin}/share/${encodeURIComponent(experience.shareToken)}`;
    setActionError('');
    setCardMessage('');
    setShareFallbackUrl('');

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${occasion} experience for ${experience.recipientName}`,
          url,
        });
        setCardMessage('Experience shared.');
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        console.error('Web Share API unavailable, falling back to clipboard:', error);
      }
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setCardMessage('Share link copied.');
        return;
      } catch (error) {
        console.error('Unable to copy share link:', error);
      }
    }

    setCardMessage('Copy this link to share the experience:');
    setShareFallbackUrl(url);
  };

  const handleDelete = () => {
    const shouldDelete = window.confirm(
      'Delete this experience permanently? This action cannot be undone.'
    );
    if (!shouldDelete) return;

    setActionError('');
    setCardMessage('');
    removeExperience(experience.id, {
      onError: (error) => setActionError(getLoadError(error)),
    });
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
        <p className={`experience-card-expiry ${isExpiredDisplay ? 'is-expired' : ''}`}>
          {expiresAt ? (
            <time dateTime={expiresAt.toISOString()}>{expiryLabel}</time>
          ) : (
            expiryLabel
          )}
        </p>
      </div>
      <div className="experience-card-actions">
        <div className="experience-card-primary-actions">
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
                disabled={isBusy}
              >
                {isStartingPayment
                  ? 'Starting checkout...'
                  : experience.status === 'PENDING_PAYMENT' ? 'Continue checkout' : 'Pay with Paystack'}
              </button>
            </>
          ) : (
            <>
              <Link className="experience-card-preview" to={`/experiences/${encodeURIComponent(experience.id)}/preview`}>
                Preview
              </Link>
              <button
                type="button"
                className="experience-card-preview experience-card-pay"
                onClick={() => void handleStartPayment()}
                disabled={isBusy}
              >
                {isStartingPayment ? 'Starting checkout...' : 'Pay to revive'}
              </button>
            </>
          )}
        </div>
        <div className="experience-card-icon-group">
          {experience.status === 'ACTIVE' && !experience.isPaymentSimulated && experience.shareToken && (
            <button
              type="button"
              className="experience-card-icon-action experience-card-share-action"
              onClick={() => void handleShare()}
              disabled={isBusy}
              aria-label="Share experience"
              title="Share experience"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="M8.59 13.51 15.42 17.49M15.41 6.51 8.59 10.49" />
              </svg>
            </button>
          )}
          {['DRAFT', 'PENDING_PAYMENT', 'ACTIVE'].includes(experience.status) && (
            <Link
              className="experience-card-icon-action experience-card-edit-action"
              to={`/form?edit=${encodeURIComponent(experience.id)}`}
              // Locked with Share and Delete while a delete or checkout is running.
              aria-disabled={isBusy || undefined}
              tabIndex={isBusy ? -1 : undefined}
              onClick={(event) => { if (isBusy) event.preventDefault(); }}
              aria-label={`Edit ${occasion} experience for ${experience.recipientName || 'someone special'}`}
              title="Edit experience"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </Link>
          )}
          <button
            type="button"
            className="experience-card-icon-action experience-card-delete-action"
            onClick={() => void handleDelete()}
            disabled={isBusy}
            aria-label={`Delete ${occasion} experience for ${experience.recipientName || 'someone special'}`}
            title="Delete experience"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M3 6h18" />
              <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          </button>
        </div>
        {actionError && (
          <p className="experience-card-payment-error" role="alert">
            {actionError}
          </p>
        )}
        {!actionError && cardMessage && (
          <p className="experience-card-payment-status" role="status">
            {cardMessage}
          </p>
        )}
        {shareFallbackUrl && (
          <a className="experience-card-share-fallback" href={shareFallbackUrl}>
            {shareFallbackUrl}
          </a>
        )}
      </div>
    </article>
  );
}

function getLoadError(error: unknown): string {
  return getApiErrorMessage(error, 'We could not load your experiences. Please try again.');
}

type DashboardView = 'active' | 'expired' | 'replies';

const VIEW_HEADINGS: Record<DashboardView, { title: string; intro: string }> = {
  active: { title: 'Active Experiences', intro: 'Manage, share, and preview your current experiences.' },
  expired: { title: 'Expired Experiences', intro: 'Revive an expired experience with a new payment.' },
  replies: { title: 'Replies', intro: 'Hearts and thank-you notes from the people you surprised.' },
};

/** Recipients' hearts and notes, stacked newest first. */
function RepliesList({ replies }: { replies: Experience[] }) {
  if (replies.length === 0) {
    return (
      <section className="dashboard-empty" aria-labelledby="dashboard-empty-title">
        <div className="dashboard-empty-heart" aria-hidden="true">♥</div>
        <h2 id="dashboard-empty-title">No replies yet</h2>
        <p>When someone opens your gift and sends you love, their heart and note will appear here.</p>
      </section>
    );
  }

  return (
    <ol className="dashboard-replies" aria-label="Replies from recipients">
      {replies.map((experience) => {
        const repliedAt = new Date(experience.recipientReplyAt ?? '');
        const recipient = experience.recipientName || 'Your recipient';
        return (
          <li key={experience.id} className="dashboard-reply">
            <span className="dashboard-reply-heart" aria-hidden="true">♥</span>
            <div className="dashboard-reply-body">
              <div className="dashboard-reply-meta">
                <p className="dashboard-reply-from">{recipient} sent you love</p>
                <time dateTime={repliedAt.toISOString()}>
                  {repliedAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </time>
              </div>
              {experience.recipientReplyMessage ? (
                <blockquote className="dashboard-reply-message">“{experience.recipientReplyMessage}”</blockquote>
              ) : (
                <p className="dashboard-reply-message is-heart-only">Sent you a heart.</p>
              )}
              <Link
                className="dashboard-reply-link"
                to={`/experiences/${encodeURIComponent(experience.id)}/preview`}
              >
                View the experience for {recipient}
              </Link>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function Dashboard() {
  const user = useAuth((state) => state.user);
  const navigate = useNavigate();
  const { data: experiences = [], isPending, error, refetch } = useExperiences(user?.id);
  const [logoutError, setLogoutError] = useState('');
  const [experienceView, setExperienceView] = useState<DashboardView>('active');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);
  const { mutateAsync, isPending: isLoggingOut } = useLogout();
  const activeExperiences = experiences.filter((experience) => experience.status !== 'EXPIRED');
  const expiredExperiences = experiences.filter((experience) => experience.status === 'EXPIRED');
  const visibleExperiences = experienceView === 'active' ? activeExperiences : expiredExperiences;
  // Newest replies first.
  const replies = experiences
    .filter((experience) => experience.recipientReplyAt)
    .sort((a, b) => Date.parse(b.recipientReplyAt ?? '') - Date.parse(a.recipientReplyAt ?? ''));
  const heading = VIEW_HEADINGS[experienceView];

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

  const handleBack = () => {
    // location.key is 'default' when the dashboard was opened directly (no in-app history).
    if (location.key !== 'default') navigate(-1);
    else navigate('/');
  };

  const closeMenu = () => setIsMenuOpen(false);

  if (isPending) return <LoadingPage />;

  const experienceTabs = (
    <>
      <button
        type="button"
        className={`dashboard-sidebar-link ${experienceView === 'active' ? 'is-selected' : ''}`}
        aria-current={experienceView === 'active' ? 'page' : undefined}
        onClick={() => setExperienceView('active')}
      >
        <span className="dashboard-sidebar-link-main">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 21s-7-4.35-9.33-9A5.4 5.4 0 0 1 12 6.09 5.4 5.4 0 0 1 21.33 12C19 16.65 12 21 12 21Z" />
          </svg>
          <span>Active Experiences</span>
        </span>
        <span className="dashboard-sidebar-count">{activeExperiences.length}</span>
      </button>
      <button
        type="button"
        className={`dashboard-sidebar-link ${experienceView === 'expired' ? 'is-selected' : ''}`}
        aria-current={experienceView === 'expired' ? 'page' : undefined}
        onClick={() => setExperienceView('expired')}
      >
        <span className="dashboard-sidebar-link-main">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>Expired Experiences</span>
        </span>
        <span className="dashboard-sidebar-count">{expiredExperiences.length}</span>
      </button>
      <button
        type="button"
        className={`dashboard-sidebar-link ${experienceView === 'replies' ? 'is-selected' : ''}`}
        aria-current={experienceView === 'replies' ? 'page' : undefined}
        onClick={() => setExperienceView('replies')}
      >
        <span className="dashboard-sidebar-link-main">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          <span>Replies</span>
        </span>
        <span className="dashboard-sidebar-count">{replies.length}</span>
      </button>
    </>
  );

  return (
    <div className="dashboard-page">
      <header className="dashboard-topbar">
        <button type="button" className="dashboard-topbar-back" onClick={handleBack} aria-label="Go back">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          <span>Back</span>
        </button>
        <Link to="/" className="dashboard-topbar-logo" aria-label="Digital Love Experience home">
          <img src={logo} alt="" />
          <span>DLE</span>
        </Link>
        <button
          type="button"
          className="dashboard-menu-toggle"
          aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMenuOpen}
          aria-controls="dashboard-sidebar"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {isMenuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </header>
      {isMenuOpen && (
        <div className="dashboard-sidebar-backdrop" onClick={closeMenu} aria-hidden="true" />
      )}
      <main className="dashboard-main">
        <aside
          id="dashboard-sidebar"
          className={`dashboard-sidebar ${isMenuOpen ? 'is-open' : ''}`}
          aria-label="Dashboard sidebar"
        >
          <div className="dashboard-sidebar-section dashboard-sidebar-experiences">
            <p className="dashboard-sidebar-heading">Experiences</p>
            <nav aria-label="Experience categories">{experienceTabs}</nav>
          </div>

          <div className="dashboard-sidebar-divider dashboard-sidebar-experiences" aria-hidden="true" />

          <div className="dashboard-sidebar-section">
            <p className="dashboard-sidebar-heading">Workspace</p>
            <nav aria-label="Workspace actions">
              <button
                type="button"
                className="dashboard-sidebar-link dashboard-sidebar-create"
                onClick={() => {
                  closeMenu();
                  navigate('/form');
                }}
              >
                <span className="dashboard-sidebar-link-main">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  <span>Create Experience</span>
                </span>
              </button>
              <Link to="/birthday" className="dashboard-sidebar-link" onClick={closeMenu}>
                <span className="dashboard-sidebar-link-main">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <path d="M7 9h10M7 13h6" />
                  </svg>
                  <span>Sample Template</span>
                </span>
              </Link>
              <Link to="/" className="dashboard-sidebar-link" onClick={closeMenu}>
                <span className="dashboard-sidebar-link-main">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="m3 10 9-7 9 7" />
                    <path d="M5 9v12h14V9M9 21v-7h6v7" />
                  </svg>
                  <span>Home</span>
                </span>
              </Link>
            </nav>
          </div>

          <div className="dashboard-sidebar-footer">
            {user && (
              <div className="dashboard-sidebar-account">
                <span className="dashboard-sidebar-avatar" aria-hidden="true">
                  {getCreatorInitials(user.fullName)}
                </span>
                <div className="dashboard-sidebar-account-meta">
                  <span className="dashboard-sidebar-account-name">{user.fullName}</span>
                  <span className="dashboard-sidebar-account-email">{user.email}</span>
                </div>
              </div>
            )}
            <button
              type="button"
              className="dashboard-sidebar-logout"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5M21 12H9" />
              </svg>
              <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
            </button>
          </div>
        </aside>
        <section className="dashboard-content">
          <nav className="dashboard-mobile-tabs" aria-label="Experience categories">
            <button
              type="button"
              className={experienceView === 'active' ? 'is-selected' : ''}
              aria-current={experienceView === 'active' ? 'page' : undefined}
              onClick={() => setExperienceView('active')}
            >
              Active ({activeExperiences.length})
            </button>
            <button
              type="button"
              className={experienceView === 'expired' ? 'is-selected' : ''}
              aria-current={experienceView === 'expired' ? 'page' : undefined}
              onClick={() => setExperienceView('expired')}
            >
              Expired ({expiredExperiences.length})
            </button>
            <button
              type="button"
              className={experienceView === 'replies' ? 'is-selected' : ''}
              aria-current={experienceView === 'replies' ? 'page' : undefined}
              onClick={() => setExperienceView('replies')}
            >
              Replies ({replies.length})
            </button>
          </nav>
          <div className="dashboard-header">
            <div className="dashboard-heading">
              <h1>{heading.title}</h1>
              <p className="dashboard-intro">{heading.intro}</p>
            </div>
          </div>

          {logoutError && <p role="alert">{logoutError}</p>}

          {error ? (
            <section className="dashboard-error" role="alert">
              <h2>We could not load your experiences</h2>
              <p>{getLoadError(error)}</p>
              <button type="button" className="dashboard-create button-primary" onClick={() => refetch()}>
                Try again
              </button>
            </section>
          ) : experienceView === 'replies' ? (
            <RepliesList replies={replies} />
          ) : visibleExperiences.length > 0 ? (
            <section aria-label={experienceView === 'active' ? 'Active experiences' : 'Expired experiences'}>
              <div className="dashboard-gallery">
                {visibleExperiences.map((experience) => (
                  <ExperienceCard key={experience.id} experience={experience} />
                ))}
              </div>
            </section>
          ) : (
            <section className="dashboard-empty" aria-labelledby="dashboard-empty-title">
              <div className="dashboard-empty-heart" aria-hidden="true">♥</div>
              <h2 id="dashboard-empty-title">
                {experienceView === 'active' ? 'Your gallery is waiting' : 'No expired experiences'}
              </h2>
              <p>
                {experienceView === 'active'
                  ? 'Create a thoughtful experience for someone special and it’ll show up here.'
                  : 'Your active experiences will appear here after their 15-day access period ends.'}
              </p>
            </section>
          )}
        </section>
      </main>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import './form.css';
import InputField from '../../components/inputfield/input';
import logo from '../../assets/logo_variant_2.svg'
import { useLocation, useNavigate } from 'react-router-dom';
import LoadingPage from '../../components/loadingpage/loader';
import { Experience } from '../../services/experience.service';
import {
  EditedPhoto,
  useExperience,
  useSaveExperienceDraft,
  useStartExperiencePayment,
  useUpdateExperience,
} from '../../hooks/use-experiences';
import { getApiErrorMessage, isAlreadyPaidError } from '../../utils/apiError';
import { useAuth } from '../../stores/authstore';
import { toBirthdayTemplateData } from '../../utils/experienceTemplateData';
import { GREETING_PRESETS, SIGNOFF_PRESETS } from '../../utils/letterPresets';
import LetterLinePicker from './LetterLinePicker';
import TemplateProductPreview from '../../components/templates/birthdaytemplate1/TemplateProductPreview';
import { getOccasionTrack, toMusicKey } from '../../utils/occasionMusic';
import GalleryPicker, { GalleryPhoto, releaseGalleryPhoto } from './GalleryPicker';
import '../dashboard/dashboard.css';
import TemplateCard from './TemplateCard';
import TemplateGallery from './TemplateGallery';
import { BirthdayTemplateData } from '../../components/templates/birthdaytemplate1/BirthdayTemplate1';
import {
  BIRTHDAY_TEMPLATES,
  BirthdayTemplateOption,
} from '../../components/templates/birthdayTemplates';
import { getOccasionConfig, OCCASION_CONFIGS } from '../../occasions/occasionConfig';
import { getOccasionTemplate, getOccasionTemplates } from '../../occasions/occasionTemplates';
import {
  EARLIEST_TOGETHER_SINCE,
  ExperienceFormErrors,
  ExperienceFormValues,
  todayIsoDate,
  validateExperienceImage,
  validateExperienceFormStep,
} from './formValidation';

interface StepConfig {
  id: number;
  title: string;
  subtitle: string;
}

const STEPS: StepConfig[] = [
  { id: 1, title: 'Basic Info', subtitle: 'Help the recipient know the creator' },
  { id: 2, title: 'Recipient Info', subtitle: 'Information for the webpage' },
  { id: 3, title: 'Experience Info', subtitle: 'Express your emotions and affection' },
  { id: 4, title: 'Payment Details', subtitle: 'Choose your preferred payment method' }
];

const THEME_COLORS = [
  { id: 'purple', name: 'Purple', preview: 'linear-gradient(135deg, #fbf6ef 0 42%, #841d1d 42% 62%, #c5a880 62%)' },
  { id: 'green', name: 'Green', preview: 'linear-gradient(135deg, #fbf6ef 0 42%, #28623c 42% 62%, #85a98d 62%)' },
  { id: 'olive', name: 'Olive', preview: 'linear-gradient(135deg, #fbf6ef 0 42%, #666619 42% 62%, #a4a46f 62%)' },
];


/** Step 3 shows this many templates; the rest are on the full templates page. */
const INLINE_TEMPLATE_COUNT = 3;

/**
 * Nested under /form (not its own top-level page) so the form stays mounted while the creator
 * browses: photos they picked are only held in memory and would otherwise be lost.
 */
export const TEMPLATE_GALLERY_PATH = '/form/templates';

interface TemplateGalleryLocationState {
  fromForm?: boolean;
}

/** The first few templates, swapping the last for the chosen one if it came from the full list. */
function getInlineTemplates(templates: BirthdayTemplateOption[], selectedKey: string) {
  const inline = templates.slice(0, INLINE_TEMPLATE_COUNT);
  const selected = templates.find((template) => template.id === selectedKey);
  if (!selected || inline.includes(selected)) return inline;
  return [...inline.slice(0, INLINE_TEMPLATE_COUNT - 1), selected];
}

interface PaymentReturnLocationState {
  paymentReturn?: {
    experience: Experience;
    shareUrl: string;
  };
}

interface PersistedFormDraft {
  activeStep: number;
  creatorName: string;
  paymentProvider: string;
  occasion: string;
  milestone: string;
  togetherSince: string;
  recipientName: string;
  recipientRelationship: string;
  heartfeltMessage: string;
  letterGreeting: string;
  letterSignoff: string;
  quoteText: string;
  addMusic: boolean;
  templateKey: string;
  selectedColor: string;
  themeMode: string;
  savedExperienceId: string;
  /** The details that experience was saved with; any change means it needs saving again. */
  savedDraftSignature: string;
}

/** Identifies a chosen photo without its contents (Files can't be stored). */
const describePhoto = (file: File | null) => (file ? `${file.name}:${file.size}:${file.lastModified}` : '');

/** The saved "Our moments" photos of an experience being edited, with their view links. */
const toSavedGalleryPhotos = (experience?: Experience): GalleryPhoto[] => (
  (experience?.galleryImagePaths ?? []).map((storedPath, index) => ({
    id: `saved-${index}`,
    storedPath,
    previewUrl: experience?.galleryImageUrls?.[index] ?? '',
  }))
);

const toEditedPhoto = (photo: GalleryPhoto): EditedPhoto => (
  photo.file ? { file: photo.file } : { storedPath: photo.storedPath }
);

const getFormDraftStorageKey = (creatorId: string) => `dle.experienceFormDraft.${creatorId}`;

function readFormDraft(creatorId: string): PersistedFormDraft | null {
  try {
    const storedDraft = window.localStorage.getItem(getFormDraftStorageKey(creatorId));
    if (!storedDraft) return null;

    const parsed: unknown = JSON.parse(storedDraft);
    if (typeof parsed !== 'object' || parsed === null) return null;

    const draft = parsed as Record<string, unknown>;
    if (
      typeof draft.activeStep !== 'number'
      || !Number.isInteger(draft.activeStep)
      || draft.activeStep < 1
      || draft.activeStep > STEPS.length
      || typeof draft.creatorName !== 'string'
      || typeof draft.paymentProvider !== 'string'
      || typeof draft.occasion !== 'string'
      || typeof draft.recipientName !== 'string'
      || typeof draft.recipientRelationship !== 'string'
      || typeof draft.heartfeltMessage !== 'string'
      || typeof draft.quoteText !== 'string'
      || typeof draft.templateKey !== 'string'
      || typeof draft.selectedColor !== 'string'
      || typeof draft.themeMode !== 'string'
      || typeof draft.savedExperienceId !== 'string'
    ) {
      return null;
    }

    return {
      activeStep: draft.activeStep,
      creatorName: draft.creatorName,
      paymentProvider: draft.paymentProvider,
      occasion: draft.occasion,
      // Drafts saved before the milestone field existed don't have it.
      milestone: typeof draft.milestone === 'string' ? draft.milestone : '',
      // Nor the anniversary date.
      togetherSince: typeof draft.togetherSince === 'string' ? draft.togetherSince : '',
      recipientName: draft.recipientName,
      recipientRelationship: draft.recipientRelationship,
      heartfeltMessage: draft.heartfeltMessage,
      letterGreeting: typeof draft.letterGreeting === 'string' ? draft.letterGreeting : '',
      letterSignoff: typeof draft.letterSignoff === 'string' ? draft.letterSignoff : '',
      quoteText: draft.quoteText,
      // Music is on unless the creator said no (older drafts didn't have this choice).
      addMusic: typeof draft.addMusic === 'boolean' ? draft.addMusic : true,
      templateKey: draft.templateKey,
      selectedColor: draft.selectedColor,
      themeMode: draft.themeMode,
      savedExperienceId: draft.savedExperienceId,
      // Older drafts didn't record this, so their saved experience is treated as out of date.
      savedDraftSignature: typeof draft.savedDraftSignature === 'string' ? draft.savedDraftSignature : '',
    };
  } catch (error) {
    console.error('Unable to restore the saved experience form:', error);
    return null;
  }
}

/**
 * The builder. `/form?edit=<id>` opens one of the creator's experiences in it instead of a new one.
 * The id is kept while the templates page (/form/templates, which drops the query) is open.
 */
export default function Form() {
  const location = useLocation();
  const isTemplateGallery = (location.pathname ?? '').replace(/\/+$/, '') === TEMPLATE_GALLERY_PATH;
  const editParam = new URLSearchParams(location.search).get('edit') ?? '';
  const [editId, setEditId] = useState(editParam);
  if (!isTemplateGallery && editParam !== editId) setEditId(editParam);

  // A fresh builder for each experience opened, and for a new one.
  return editId ? <EditExperienceForm key={editId} id={editId} /> : <ExperienceForm key="new" />;
}

function EditExperienceForm({ id }: { id: string }) {
  const navigate = useNavigate();
  const { data: experience, isPending, isFetching, error, refetch } = useExperience(id);
  // Filled in once: refreshing the experience after a save must not reset what is on screen.
  const [loaded, setLoaded] = useState<Experience | null>(null);
  if (!loaded && !isFetching && experience && experience.status !== 'EXPIRED') setLoaded(experience);

  if (loaded) return <ExperienceForm editExperience={loaded} />;
  if (isPending || (isFetching && !loaded)) return <LoadingPage />;

  if (experience?.status === 'EXPIRED') {
    return (
      <main className="dashboard-page">
        <section className="dashboard-preview-error" role="status">
          <h1>This experience has expired</h1>
          <p>Expired experiences can no longer be edited.</p>
          <button type="button" className="dashboard-preview-back" onClick={() => navigate('/dashboard')}>
            Back to your experiences
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <section className="dashboard-preview-error" role="alert">
        <h1>We could not open this experience for editing</h1>
        <p>
          {error
            ? getApiErrorMessage(error, 'We could not load this experience. Please try again.')
            : 'This experience could not be found.'}
        </p>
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

function ExperienceForm({ editExperience }: { editExperience?: Experience }) {
  const location = useLocation();
  const isTemplateGallery = (location.pathname ?? '').replace(/\/+$/, '') === TEMPLATE_GALLERY_PATH;
  const paymentReturn = (location.state as PaymentReturnLocationState | null)?.paymentReturn;
  // Editing an experience, or back from checkout: the builder starts from that experience.
  const initial = editExperience ?? paymentReturn?.experience;
  const isEditing = Boolean(editExperience);
  // Once published, the payment step is done and the recipient's name and occasion are locked.
  const isEditingPublished = editExperience?.status === 'ACTIVE'
    && !editExperience.isPaymentSimulated && Boolean(editExperience.shareToken);
  const steps = isEditingPublished ? STEPS.slice(0, 3) : STEPS;
  // Paid for at least once (live, or being paid for again): the recipient and occasion stay as they were.
  const isLocked = editExperience?.status === 'ACTIVE' || Boolean(editExperience?.activatedAt);
  const lockedNotice = isLocked && (
    <div className="payment-notice" role="status">
      <strong>{isEditingPublished ? 'Editing a published experience' : 'This experience was paid for before'}</strong>
      <p>
        {isEditingPublished && 'Changes go live on the same link when you save. '}
        The recipient's name and occasion can't be changed.
      </p>
    </div>
  );
  const creatorId = useAuth((state) => state.user?.id);
  const [restoredDraft] = useState(() => creatorId && !initial ? readFormDraft(creatorId) : null);
  const [activeStep, setActiveStep] = useState<number>(paymentReturn ? 4 : restoredDraft?.activeStep ?? 1);
  const [creatorName, setCreatorName] = useState(initial?.creatorName ?? restoredDraft?.creatorName ?? '');
  const [paymentProvider, setPaymentProvider] = useState(initial?.paymentProvider ?? restoredDraft?.paymentProvider ?? '');
  const [occasion, setOccasion] = useState<string>(initial?.occasion ?? restoredDraft?.occasion ?? '');
  const [milestone, setMilestone] = useState(initial?.milestone ?? restoredDraft?.milestone ?? '');
  const [togetherSince, setTogetherSince] = useState(
    initial?.togetherSince?.slice(0, 10) ?? restoredDraft?.togetherSince ?? ''
  );
  const [recipientName, setRecipientName] = useState(initial?.recipientName ?? restoredDraft?.recipientName ?? '');
  const [recipientWhatsapp, setRecipientWhatsapp] = useState(initial?.recipientRelationship ?? restoredDraft?.recipientRelationship ?? '');
  const [heartfeltMessage, setHeartfeltMessage] = useState(initial?.heartfeltMessage ?? restoredDraft?.heartfeltMessage ?? '');
  const [letterGreeting, setLetterGreeting] = useState(initial?.letterGreeting ?? restoredDraft?.letterGreeting ?? '');
  const [letterSignoff, setLetterSignoff] = useState(initial?.letterSignoff ?? restoredDraft?.letterSignoff ?? '');
  const [addMusic, setAddMusic] = useState(
    initial ? Boolean(initial.musicKey) : restoredDraft?.addMusic ?? true
  );
  const [songLink, setSongLink] = useState(initial?.quoteText ?? restoredDraft?.quoteText ?? '');
  const [templateKey, setTemplateKey] = useState(initial?.templateKey ?? restoredDraft?.templateKey ?? '');
  const [templateBeingPreviewed, setTemplateBeingPreviewed] = useState('');
  const [selectedColor, setSelectedColor] = useState(initial?.selectedColor ?? restoredDraft?.selectedColor ?? 'purple');
  const [themeMode, setThemeMode] = useState(initial?.themeMode ?? restoredDraft?.themeMode ?? 'dark');
  const [heroImageFile, setHeroImageFile] = useState<File | null>(null);
  // The saved top photo of an experience being edited, kept until it is removed or replaced.
  const [savedHeroImagePath, setSavedHeroImagePath] = useState(editExperience?.heroImagePath ?? '');
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhoto[]>(() => toSavedGalleryPhotos(editExperience));
  const galleryPhotosRef = useRef<GalleryPhoto[]>([]);
  galleryPhotosRef.current = galleryPhotos;
  const [heroImagePreviewUrl, setHeroImagePreviewUrl] = useState(initial?.heroImageUrl ?? '');
  const [fieldErrors, setFieldErrors] = useState<ExperienceFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
  const [showExperiencePreview, setShowExperiencePreview] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(Boolean(paymentReturn));
  const [isPaymentComplete, setIsPaymentComplete] = useState(Boolean(paymentReturn));
  const [shareUrl, setShareUrl] = useState(paymentReturn?.shareUrl ?? (
    isEditingPublished && editExperience?.shareToken
      ? `${window.location.origin}/share/${encodeURIComponent(editExperience.shareToken)}`
      : ''
  ));
  const [shareToken, setShareToken] = useState(initial?.shareToken ?? '');
  const [previewUrl, setPreviewUrl] = useState('');
  const [savedExperienceId, setSavedExperienceId] = useState(initial?.id ?? restoredDraft?.savedExperienceId ?? '');
  const [savedDraftSignature, setSavedDraftSignature] = useState(restoredDraft?.savedDraftSignature ?? '');
  const [linkCopied, setLinkCopied] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [persistenceError, setPersistenceError] = useState('');
  const navigate = useNavigate();
  const templatePreviewRef = useRef<HTMLDialogElement>(null);
  const templatePickerRef = useRef<HTMLFieldSetElement>(null);
  const wasTemplateGallery = useRef(isTemplateGallery);
  const experiencePreviewRef = useRef<HTMLDialogElement>(null);
  const heroImageInputRef = useRef<HTMLInputElement>(null);
  const { mutateAsync: saveExperienceDraft } = useSaveExperienceDraft();
  const { mutateAsync: updateExperience } = useUpdateExperience();
  const { mutateAsync: startExperiencePayment } = useStartExperiencePayment();
  const formValues: ExperienceFormValues = {
    creatorName,
    paymentProvider,
    occasion,
    milestone,
    togetherSince,
    recipientName,
    recipientRelationship: recipientWhatsapp,
    heartfeltMessage,
    letterGreeting,
    letterSignoff,
    quoteText: songLink,
    templateKey,
    selectedColor,
    themeMode,
    heroImageFile,
    galleryImageFiles: galleryPhotos.flatMap((photo) => (photo.file ? [photo.file] : [])),
  };
  // After checkout, or after saving changes to a published experience, the link is live.
  const showsLiveLink = isPaymentComplete || isEditingPublished;
  const occasionConfig = getOccasionConfig(occasion);
  const availableTemplates = getOccasionTemplates(occasion);
  const inlineTemplates = getInlineTemplates(availableTemplates, templateKey);
  const hasMoreTemplates = availableTemplates.length > INLINE_TEMPLATE_COUNT;
  const occasionLabel = occasionConfig?.label ?? '';
  const previewedTemplate = availableTemplates.find((template) => template.id === templateBeingPreviewed);
  const hasMusicTrack = Boolean(getOccasionTrack(occasion));
  // The creator's own preview uses the template they picked (validation ensures there is one).
  const SelectedTemplate = (
    getOccasionTemplate(occasion, templateKey) ?? availableTemplates[0] ?? BIRTHDAY_TEMPLATES[0]
  ).component;

  useEffect(() => {
    // The device keeps one new experience in progress; editing a saved one leaves it alone.
    if (!creatorId || isEditing) return;

    const storageKey = getFormDraftStorageKey(creatorId);
    try {
      if (paymentReturn) {
        window.localStorage.removeItem(storageKey);
        setPersistenceError('');
        return;
      }

      const draft: PersistedFormDraft = {
        activeStep,
        creatorName,
        paymentProvider,
        occasion,
        milestone,
        togetherSince,
        recipientName,
        recipientRelationship: recipientWhatsapp,
        heartfeltMessage,
        letterGreeting,
        letterSignoff,
        quoteText: songLink,
        addMusic,
        templateKey,
        selectedColor,
        themeMode,
        savedExperienceId,
        savedDraftSignature,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
      setPersistenceError('');
    } catch (error) {
      console.error('Unable to save the experience form progress:', error);
      setPersistenceError('Your progress could not be saved on this device. Please keep this page open.');
    }
  }, [
    activeStep,
    creatorId,
    creatorName,
    heartfeltMessage,
    isEditing,
    letterGreeting,
    letterSignoff,
    milestone,
    togetherSince,
    addMusic,
    occasion,
    paymentProvider,
    paymentReturn,
    recipientName,
    recipientWhatsapp,
    savedDraftSignature,
    savedExperienceId,
    selectedColor,
    songLink,
    templateKey,
    themeMode,
  ]);

  // Free the gallery thumbnails' object URLs when leaving the form.
  useEffect(() => () => {
    galleryPhotosRef.current.forEach(releaseGalleryPhoto);
  }, []);

  useEffect(() => {
    // Only a photo picked here has an object URL to free; a saved photo's is a view link.
    if (!heroImagePreviewUrl.startsWith('blob:')) return;
    return () => URL.revokeObjectURL(heroImagePreviewUrl);
  }, [heroImagePreviewUrl]);

  // Start the templates page at the top, and land back on the picker when returning from it.
  useEffect(() => {
    if (isTemplateGallery) {
      window.scrollTo(0, 0);
    } else if (wasTemplateGallery.current) {
      templatePickerRef.current?.scrollIntoView({ block: 'start' });
    }
    wasTemplateGallery.current = isTemplateGallery;
  }, [isTemplateGallery]);

  useEffect(() => {
    const dialog = templatePreviewRef.current;
    if (!dialog) return;

    if (showTemplatePreview && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) dialog.close();
    };
  }, [showTemplatePreview]);

  useEffect(() => {
    const dialog = experiencePreviewRef.current;
    if (!dialog) return;

    if (showExperiencePreview && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) dialog.close();
    };
  }, [showExperiencePreview]);

  const validateSteps = (steps: number[]) => {
    const errors: ExperienceFormErrors = {};
    let firstInvalidStep: number | null = null;

    for (const step of steps) {
      const stepErrors = validateExperienceFormStep(step, formValues);
      Object.assign(errors, stepErrors);
      if (firstInvalidStep === null && Object.keys(stepErrors).length > 0) {
        firstInvalidStep = step;
      }
    }

    setFieldErrors(errors);
    if (firstInvalidStep !== null) setActiveStep(firstInvalidStep);
    return firstInvalidStep === null;
  };

  const clearFieldError = (field: keyof ExperienceFormValues) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  /**
   * Saves the experience as it is now and returns its ID. The last saved experience is reused
   * only while nothing has changed since; otherwise (or with `forceNew`) a new one is saved, so
   * checkout always charges for exactly what the creator sees. An experience being edited is
   * updated in place instead.
   */
  const ensureDraftSaved = async ({ forceNew = false } = {}) => {
    const draft = {
      creatorName,
      recipientName,
      recipientRelationship: recipientWhatsapp,
      occasion,
      milestone,
      togetherSince,
      templateKey,
      heartfeltMessage,
      letterGreeting,
      letterSignoff,
      quoteText: songLink,
      musicKey: toMusicKey(addMusic, occasion),
      selectedColor,
      themeMode,
      paymentProvider,
    };
    const signature = JSON.stringify({
      draft,
      photos: [
        heroImageFile ? describePhoto(heroImageFile) : savedHeroImagePath,
        ...galleryPhotos.map((photo) => (photo.file ? describePhoto(photo.file) : photo.storedPath)),
      ],
    });
    if (!forceNew && savedExperienceId && savedDraftSignature === signature) return savedExperienceId;

    if (editExperience) {
      const experience = await updateExperience({
        id: editExperience.id,
        draft,
        heroImage: heroImageFile ? { file: heroImageFile } : savedHeroImagePath ? { storedPath: savedHeroImagePath } : null,
        galleryImages: galleryPhotos.map(toEditedPhoto),
      });
      setSavedDraftSignature(signature);
      return experience.id;
    }

    const galleryImageFiles = galleryPhotos.flatMap((photo) => (photo.file ? [photo.file] : []));
    const experience = await saveExperienceDraft({ draft, heroImageFile, galleryImageFiles });
    setSavedExperienceId(experience.id);
    setSavedDraftSignature(signature);
    return experience.id;
  };

  const handleNext = () => {
    if (activeStep < steps.length && validateSteps([activeStep])) {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleProceedToPreview = () => {
    if (validateSteps([1, 2, 3])) {
      setShowExperiencePreview(true);
    }
  };

  // Same mapping as the shared page, dated today: the day it would go live if paid now.
  const getExperiencePreviewData = (): Partial<BirthdayTemplateData> => {
    const data: Partial<BirthdayTemplateData> = toBirthdayTemplateData({
      recipientName,
      creatorName,
      occasion,
      milestone,
      togetherSince,
      heroImageUrl: heroImagePreviewUrl || undefined,
      galleryImageUrls: galleryPhotos.map((photo) => photo.previewUrl),
      heartfeltMessage,
      letterGreeting,
      letterSignoff,
      quoteText: songLink.trim(),
      createdAt: new Date().toISOString(),
    });
    // Without a photo the template shows its own artwork, so keep that artwork's description.
    if (heroImageFile || savedHeroImagePath) {
      data.heroImageAlt = `${occasionLabel || 'Celebration'} photo for ${recipientName}`;
    } else {
      delete data.heroImageAlt;
    }
    return data;
  };

  const continueToPaymentDetails = () => {
    setShowExperiencePreview(false);
    setActiveStep(4);
  };

  const handleStepNavigation = (targetStep: number) => {
    if (isPaymentComplete) return;

    if (targetStep === 4 && activeStep < 4) {
      handleProceedToPreview();
      return;
    }

    if (targetStep <= activeStep) {
      setActiveStep(targetStep);
      return;
    }

    if (validateSteps(Array.from({ length: targetStep - 1 }, (_, index) => index + 1))) {
      setActiveStep(targetStep);
    }
  };

  const handleBack = () => {
    if (isPaymentComplete) {
      navigate('/dashboard');
      return;
    }

    if (activeStep > 1){

        setActiveStep((prev) => prev - 1)
    }else{
        navigate(isEditing ? '/dashboard' : '/')
    }
  };

  const handleCompleteExperience = async () => {
    if (isSubmitting) return;
    if (!validateSteps([1, 2, 3, 4])) return;
    if (!creatorId) {
      navigate('/login', { state: { from: { pathname: '/form' } } });
      return;
    }

    setSubmitError('');
    setCopyError('');
    setLinkCopied(false);
    setIsSubmitting(true);
    try {
      const experienceId = await ensureDraftSaved();
      setPreviewUrl(`${window.location.origin}/experiences/${encodeURIComponent(experienceId)}/preview`);
      setShowSuccessModal(true);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'We could not save this experience. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProceedToPaystack = async () => {
    if (isSubmitting) return;
    if (!validateSteps([1, 2, 3, 4])) return;
    if (!creatorId) {
      navigate('/login', { state: { from: { pathname: '/form' } } });
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);
    try {
      const experienceId = await ensureDraftSaved();
      try {
        await startExperiencePayment(experienceId);
      } catch (error) {
        // The remembered experience was already paid for (e.g. checkout finished in another tab
        // or the return from Paystack never reached this page). Save these details as a new one.
        // An experience being edited shares its saved photos, so it is never copied.
        if (!isAlreadyPaidError(error) || isEditing) throw error;
        await startExperiencePayment(await ensureDraftSaved({ forceNew: true }));
      }
    } catch (error) {
      setSubmitError(getApiErrorMessage(
        error,
        'We could not start Paystack checkout. Your draft is saved; please try again.'
      ));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Published experiences: saves the changes, which go live on the same link. */
  const handleSaveChanges = async () => {
    if (isSubmitting) return;
    if (!validateSteps([1, 2, 3])) {
      setShowExperiencePreview(false);
      return;
    }

    setShowExperiencePreview(false);
    setSubmitError('');
    setCopyError('');
    setLinkCopied(false);
    setIsSubmitting(true);
    try {
      await ensureDraftSaved();
      setShowSuccessModal(true);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'We could not save your changes. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(showsLiveLink ? shareUrl : previewUrl);
      setLinkCopied(true);
      setCopyError('');
    } catch (error) {
      console.error('Unable to copy the experience link:', error);
      setLinkCopied(false);
      setCopyError('Could not copy the link. You can select and copy it manually.');
    }
  };

  const handleCreateAnother = () => {
    // Leaves the experience being edited for a new, empty builder.
    if (isEditing) {
      navigate('/form');
      return;
    }
    setShowSuccessModal(false);
    setIsPaymentComplete(false);
    setShareUrl('');
    setShareToken('');
    setActiveStep(1);
    setCreatorName('');
    setPaymentProvider('');
    setOccasion('');
    setMilestone('');
    setRecipientName('');
    setRecipientWhatsapp('');
    setHeartfeltMessage('');
    setLetterGreeting('');
    setLetterSignoff('');
    setSongLink('');
    setAddMusic(true);
    setTemplateKey('');
    setTemplateBeingPreviewed('');
    setSelectedColor('purple');
    setThemeMode('dark');
    setHeroImageFile(null);
    setHeroImagePreviewUrl('');
    galleryPhotos.forEach(releaseGalleryPhoto);
    setGalleryPhotos([]);
    setFieldErrors({});
    setSavedExperienceId('');
    setSavedDraftSignature('');
    setPreviewUrl('');
    setSubmitError('');
    setCopyError('');
  };

  const openTemplatePreview = (templateId: string) => {
    setTemplateBeingPreviewed(templateId);
    setShowTemplatePreview(true);
  };

  // Kept on the templates page's address, so a refresh there stays on this experience.
  const editQuery = editExperience ? `?edit=${encodeURIComponent(editExperience.id)}` : '';

  const openTemplateGallery = () => {
    const state: TemplateGalleryLocationState = { fromForm: true };
    navigate(`${TEMPLATE_GALLERY_PATH}${editQuery}`, { state });
  };

  const closeTemplateGallery = () => {
    // Step back through history when we came from the form, so the browser's Back button and
    // ours agree; a direct visit (e.g. a refresh) replaces the entry instead.
    if ((location.state as TemplateGalleryLocationState | null)?.fromForm) {
      navigate(-1);
    } else {
      navigate(`/form${editQuery}`, { replace: true });
    }
  };

  const selectPreviewedTemplate = () => {
    if (!previewedTemplate) return;
    setTemplateKey(previewedTemplate.id);
    clearFieldError('templateKey');
    setShowTemplatePreview(false);
    if (isTemplateGallery) closeTemplateGallery();
  };

  return (
    // 🌸 Main page container with floral framing styles applied
    <div className="stepper-window-frame">
      {isTemplateGallery ? (
        <TemplateGallery
          occasionLabel={occasionLabel}
          templates={availableTemplates}
          selectedTemplateKey={templateKey}
          onPreview={openTemplatePreview}
          onBack={closeTemplateGallery}
        />
      ) : (
      <div className="stepper-page-container">
        
        {/* 🧭 LEFT SIDEBAR */}
        <aside className="stepper-sidebar">
          <div className="sidebar-brand-wrapper">
            <button className="stepper-circle-back" onClick={handleBack} type="button">
              &larr;
            </button>
            <div className="brand-logo-placeholder">
              <img src={logo} alt="DLE" />
            </div>
          </div>

          <nav className="steps-list" aria-label="Progress tracker">
            {steps.map((step) => {
              const isActive = step.id === activeStep;
              const isCompleted = step.id < activeStep;
              
              return (
                <button
                  type="button"
                  key={step.id} 
                  className={`step-item-row ${isActive ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''}`}
                  onClick={() => handleStepNavigation(step.id)}
                  disabled={isPaymentComplete && step.id !== 4}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={`Go to step ${step.id}: ${step.title}`}
                >
                  <div className="step-badge-number-container">
                    {isCompleted ? '✓' : step.id}
                  </div>
                  <div className="step-text-meta">
                    <span className="step-title-text">{step.title}</span>
                    <span className="step-subtitle-text">{step.subtitle}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* ⬜ CENTERED WHITE WORKSPACE CARD PANEL */}
        <main className="stepper-content-workspace">
          <div className="workspace-inner-card" data-step={activeStep}>

            <header className="workspace-header-heading">
              <div className="workspace-header-tools">
                <p className={`form-persistence-status ${persistenceError ? 'is-error' : ''}`} role={persistenceError ? 'alert' : 'status'}>
                  {persistenceError || (isEditingPublished
                    ? 'Editing your published experience'
                    : isEditing ? 'Editing your saved draft' : 'Your progress saves automatically')}
                </p>
                <nav className="form-quick-navigation" aria-label="Form navigation">
                  <button type="button" aria-label="Go to home page" onClick={() => navigate('/')}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <path d="m3 10 9-7 9 7" />
                      <path d="M5 9v12h14V9M9 21v-7h6v7" />
                    </svg>
                  </button>
                  <button type="button" aria-label="Go to dashboard" onClick={() => navigate('/dashboard')}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21a8 8 0 0 1 16 0" />
                    </svg>
                  </button>
                </nav>
              </div>
              <h1>Everything You Need for Any Special Moment</h1>
              <h2>{steps[activeStep - 1].title}</h2>
            </header>

            <section className="workspace-form-body-panel">
              {activeStep === 1 && (
                <div className="step-form-fade-in">
                  {lockedNotice}
                  <InputField
                    label="Full Name"
                    multiline={false}
                    value={creatorName}
                    required
                    maxLength={120}
                    error={fieldErrors.creatorName}
                    onChange={(event) => {
                      setCreatorName(event.target.value);
                      clearFieldError('creatorName');
                    }}
                  />
                  
                  {/* Select Occasion Input Field Dropdown */}
                  <div className={`dropdown-select-container ${isLocked ? 'is-disabled' : ''}`}>
                    <select 
                      className={`custom-select-element ${occasion ? 'has-value' : ''}`}
                      value={occasion}
                      required
                      disabled={isLocked}
                      aria-invalid={Boolean(fieldErrors.occasion)}
                      aria-describedby={fieldErrors.occasion ? 'occasion-error' : undefined}
                      onChange={(event) => {
                        setOccasion(event.target.value);
                        setTemplateKey('');
                        // A milestone ("Thirty years") only makes sense for some occasions.
                        if (!getOccasionConfig(event.target.value)?.hasMilestone) setMilestone('');
                        // So does the date a couple got together.
                        if (!getOccasionConfig(event.target.value)?.hasTogetherSince) setTogetherSince('');
                        clearFieldError('occasion');
                        clearFieldError('templateKey');
                      }}
                    >
                      <option value="" disabled hidden></option>
                      {OCCASION_CONFIGS.map((config) => (
                        <option key={config.id} value={config.id}>{config.label}</option>
                      ))}
                    </select>
                    <label className="select-floating-label">Select Occasion</label>
                    <div className="select-arrow-icon">&#x25BC;</div>
                    {fieldErrors.occasion && <span id="occasion-error" className="form-field-error" role="alert">{fieldErrors.occasion}</span>}
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="step-form-fade-in form-fields-stack">
                  {lockedNotice}
                  <InputField
                    label="Recipient Full Name"
                    multiline={false}
                    value={recipientName}
                    required
                    disabled={isLocked}
                    maxLength={120}
                    error={fieldErrors.recipientName}
                    onChange={(event) => {
                      setRecipientName(event.target.value);
                      clearFieldError('recipientName');
                    }}
                  />
                  {occasionConfig?.hasMilestone !== false && (
                    <InputField
                      label="Milestone, e.g. Thirty years (optional)"
                      multiline={false}
                      value={milestone}
                      maxLength={60}
                      error={fieldErrors.milestone}
                      onChange={(event) => {
                        setMilestone(event.target.value);
                        clearFieldError('milestone');
                      }}
                    />
                  )}
                  {occasionConfig?.hasTogetherSince && (
                    <InputField
                      label="Together since (optional)"
                      multiline={false}
                      type="date"
                      value={togetherSince}
                      min={EARLIEST_TOGETHER_SINCE}
                      max={todayIsoDate()}
                      error={fieldErrors.togetherSince}
                      onChange={(event) => {
                        setTogetherSince(event.target.value);
                        clearFieldError('togetherSince');
                      }}
                    />
                  )}
                  <InputField
                    label="Relation With Recipient (optional)"
                    multiline={false}
                    value={recipientWhatsapp}
                    maxLength={120}
                    error={fieldErrors.recipientRelationship}
                    onChange={(event) => {
                      setRecipientWhatsapp(event.target.value);
                      clearFieldError('recipientRelationship');
                    }}
                  />
                  <InputField
                    label="Write your heartfelt message"
                    multiline={true}
                    rows={4}
                    value={heartfeltMessage}
                    required
                    maxLength={10000}
                    error={fieldErrors.heartfeltMessage}
                    onChange={(event) => {
                      setHeartfeltMessage(event.target.value);
                      clearFieldError('heartfeltMessage');
                    }}
                  />
                  <LetterLinePicker
                    label="How the letter opens"
                    customLabel="Your opening, e.g. My sunshine,"
                    presets={GREETING_PRESETS}
                    value={letterGreeting}
                    recipientName={recipientName}
                    error={fieldErrors.letterGreeting}
                    onChange={(value) => {
                      setLetterGreeting(value);
                      clearFieldError('letterGreeting');
                    }}
                  />
                  <LetterLinePicker
                    label="How the letter closes"
                    customLabel="Your closing, e.g. Your partner in crime,"
                    presets={SIGNOFF_PRESETS}
                    value={letterSignoff}
                    recipientName={recipientName}
                    error={fieldErrors.letterSignoff}
                    onChange={(value) => {
                      setLetterSignoff(value);
                      clearFieldError('letterSignoff');
                    }}
                  />
                </div>
              )}

              {activeStep === 3 && (
                <div className="step-form-fade-in form-fields-stack">
                  <fieldset className="experience-image-upload">
                    <legend className="color-palette-label">Add a photo (optional)</legend>
                    <p id="hero-image-help" className="experience-image-help">
                      This photo will appear at the top of your template. Use a JPEG, PNG, or WebP image up to 5 MB.
                    </p>
                    <input
                      ref={heroImageInputRef}
                      id="experience-hero-image"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      aria-label="Upload a photo"
                      aria-invalid={Boolean(fieldErrors.heroImageFile)}
                      aria-describedby={fieldErrors.heroImageFile ? 'hero-image-error' : 'hero-image-help'}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;

                        const error = validateExperienceImage(file);
                        if (error) {
                          setFieldErrors((current) => ({ ...current, heroImageFile: error }));
                          event.target.value = '';
                          return;
                        }

                        setHeroImageFile(file);
                        setSavedHeroImagePath('');
                        setHeroImagePreviewUrl(URL.createObjectURL(file));
                        clearFieldError('heroImageFile');
                      }}
                    />
                    {fieldErrors.heroImageFile && (
                      <p id="hero-image-error" className="form-field-error" role="alert">
                        {fieldErrors.heroImageFile}
                      </p>
                    )}
                    {(heroImageFile || savedHeroImagePath) && (heroImagePreviewUrl || savedHeroImagePath) && (
                      <div className="experience-image-selected">
                        {heroImagePreviewUrl && <img src={heroImagePreviewUrl} alt={`Selected for ${recipientName}`} />}
                        <div>
                          <span className="experience-image-filename">{heroImageFile?.name ?? 'Current photo'}</span>
                          <button
                            type="button"
                            className="experience-image-remove"
                            onClick={() => {
                              setHeroImageFile(null);
                              setSavedHeroImagePath('');
                              setHeroImagePreviewUrl('');
                              clearFieldError('heroImageFile');
                              if (heroImageInputRef.current) heroImageInputRef.current.value = '';
                            }}
                          >
                            Remove photo
                          </button>
                        </div>
                      </div>
                    )}
                  </fieldset>

                  <GalleryPicker
                    photos={galleryPhotos}
                    error={fieldErrors.galleryImageFiles}
                    onChange={setGalleryPhotos}
                    onError={(message) => setFieldErrors((current) => {
                      const next = { ...current };
                      if (message) next.galleryImageFiles = message;
                      else delete next.galleryImageFiles;
                      return next;
                    })}
                  />

                  <InputField
                    label="Send an inspirational quote(optional)"
                    multiline={false}
                    value={songLink}
                    maxLength={1000}
                    error={fieldErrors.quoteText}
                    onChange={(event) => {
                      setSongLink(event.target.value);
                      clearFieldError('quoteText');
                    }}
                  />

                  {/* Only offered for occasions that have a track (none for Christmas yet). */}
                  {hasMusicTrack && (
                  <fieldset className="music-choice">
                    <legend className="color-palette-label">Add background music?</legend>
                    <p className="music-choice-hint">
                      We’ll play a cheerful, royalty-free track that suits the occasion, starting when your recipient opens the present.
                    </p>
                    <div className="theme-toggle-row">
                      {([true, false] as const).map((choice) => (
                        <label className="radio-option" key={String(choice)}>
                          <input
                            type="radio"
                            name="addMusic"
                            checked={addMusic === choice}
                            onChange={() => setAddMusic(choice)}
                          />
                          <span className="custom-radio-circle" aria-hidden="true" />
                          <span>{choice ? 'Yes, add music' : 'No music'}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  )}

                  <fieldset className="color-picker-fieldset">
                    <legend className="color-palette-label">Choose a color palette</legend>
                    <div className="color-cards-grid">
                      {THEME_COLORS.map((color) => (
                        <button
                          key={color.id}
                          type="button"
                          className={`color-card color-card-${color.id} ${selectedColor === color.id ? 'selected' : ''}`}
                          style={{ background: color.preview }}
                          aria-label={`${color.name} color palette`}
                          aria-pressed={selectedColor === color.id}
                          onClick={() => {
                            setSelectedColor(color.id);
                            clearFieldError('selectedColor');
                          }}
                        >
                          <span className="radio-dot" aria-hidden="true" />
                          <span className="color-card-label">{color.name}</span>
                        </button>
                      ))}
                    </div>
                    {fieldErrors.selectedColor && <p className="form-field-error" role="alert">{fieldErrors.selectedColor}</p>}
                  </fieldset>

                  <fieldset className="theme-picker">
                    <legend className="color-palette-label">Choose a template theme</legend>
                    <div className="theme-toggle-row">
                      {(['light', 'dark'] as const).map((theme) => (
                        <label className="radio-option" key={theme}>
                          <input
                            type="radio"
                            name="themeMode"
                            value={theme}
                            checked={themeMode === theme}
                            onChange={() => {
                              setThemeMode(theme);
                              clearFieldError('themeMode');
                            }}
                          />
                          <span className="custom-radio-circle" aria-hidden="true" />
                          <span>{theme === 'light' ? 'Light' : 'Dark'}</span>
                        </label>
                      ))}
                    </div>
                    {fieldErrors.themeMode && <p className="form-field-error" role="alert">{fieldErrors.themeMode}</p>}
                  </fieldset>

                  <fieldset className="template-picker" ref={templatePickerRef}>
                    <legend className="color-palette-label">
                      {occasionLabel ? `Choose a ${occasionLabel.toLowerCase()} template` : 'Choose a template'}
                    </legend>
                    {inlineTemplates.length > 0 ? (
                      <>
                        <div className="template-cards-grid">
                          {inlineTemplates.map((template) => (
                            <TemplateCard
                              key={template.id}
                              template={template}
                              selected={templateKey === template.id}
                              onPreview={openTemplatePreview}
                            />
                          ))}
                        </div>
                        {hasMoreTemplates && (
                          <button type="button" className="template-view-more" onClick={openTemplateGallery}>
                            View more templates <span aria-hidden="true">→</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="template-empty-state">Choose an occasion to see its available templates.</p>
                    )}
                    {fieldErrors.templateKey && <p className="form-field-error" role="alert">{fieldErrors.templateKey}</p>}
                  </fieldset>
                </div>
              )}

              {activeStep === 4 && isPaymentComplete && (
                <div className="payment-notice" role="status">
                  <strong>Payment confirmed</strong>
                  <p>Your experience is live and ready to share. Use the link in the confirmation window or open it directly.</p>
                </div>
              )}
              {activeStep === 4 && !isPaymentComplete && (
                <div className="step-form-fade-in form-fields-stack">
                  <div className="payment-notice" role="status">
                    <strong>Pay securely with Paystack</strong>
                    <p>Your choice opens card or mobile-money checkout. Paystack collects the required payment details there, and only verified payment makes the experience shareable.</p>
                  </div>
                  <div className="dropdown-select-container">
                    <select
                      id="payment-provider"
                      className={`custom-select-element ${paymentProvider ? 'has-value' : ''}`}
                      value={paymentProvider}
                      required
                      aria-invalid={Boolean(fieldErrors.paymentProvider)}
                      aria-describedby={fieldErrors.paymentProvider ? 'payment-provider-error' : undefined}
                      onChange={(event) => {
                        const provider = event.target.value;
                        setPaymentProvider(provider);
                        clearFieldError('paymentProvider');
                      }}
                    >
                      <option value="" disabled hidden></option>
                      <option value="momo">Mobile Money (MTN)</option>
                      <option value="telecel">Telecel Cash</option>
                      <option value="card">Debit or credit card</option>
                    </select>
                    <label className="select-floating-label" htmlFor="payment-provider">
                      Preferred Payment Method
                    </label>
                    <div className="select-arrow-icon">&#x25BC;</div>
                    {fieldErrors.paymentProvider && (
                      <span id="payment-provider-error" className="form-field-error" role="alert">
                        {fieldErrors.paymentProvider}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </section>

            {submitError && <p className="form-submit-error" role="alert">{submitError}</p>}

            <footer className="workspace-actions-footer">
              <button 
                className="action-link-btn back" 
                onClick={handleBack} 
                style={{ visibility: activeStep === 1 ? 'hidden' : 'visible' }}
              >
                <span>Back</span>
              </button>
              {activeStep === 4 && !isPaymentComplete && (
                <button
                  type="button"
                  className="action-link-btn save-draft"
                  onClick={handleCompleteExperience}
                  disabled={isSubmitting}
                >
                  <span>Save Draft</span>
                </button>
              )}
              {isPaymentComplete ? (
                <button
                  type="button"
                  className="action-link-btn next"
                  onClick={() => navigate('/dashboard')}
                >
                  <span>Go to dashboard</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="action-link-btn next"
                  onClick={
                    activeStep === 4
                      ? handleProceedToPaystack
                      : activeStep === 3
                        ? handleProceedToPreview
                        : handleNext
                  }
                  disabled={isSubmitting}
                >
                  <span>
                    {activeStep === 4
                      ? 'Continue to Paystack'
                      : activeStep === 3 ? 'Proceed To Preview' : 'Next'}
                  </span>
                </button>
              )}
            </footer>

          </div>
        </main>
      </div>
      )}

      {showTemplatePreview && (
        <dialog
          ref={templatePreviewRef}
          className="template-preview-dialog"
          aria-labelledby="template-preview-title"
          onClose={() => setShowTemplatePreview(false)}
        >
          <button
            type="button"
            className="template-preview-close"
            autoFocus
            onClick={() => setShowTemplatePreview(false)}
          >
            Close preview
          </button>
          {/* Shows the template exactly as recipients get it (reveal, gift opening, music, photos,
              reply), minus the "create your own" ending that only recipients see. */}
          <TemplateProductPreview
            template={previewedTemplate?.component}
            className={`experience-color-${selectedColor} experience-theme-${themeMode}`}
            occasion={occasion}
            musicEnabled={addMusic}
          />
          <footer className="template-preview-footer">
            <div>
              <h2 id="template-preview-title">{previewedTemplate?.name || 'Template'}</h2>
              <p>Review the complete template, then choose it for your experience.</p>
            </div>
            <button type="button" className="template-select-button" onClick={selectPreviewedTemplate}>
              Use this template
            </button>
          </footer>
        </dialog>
      )}

      {showExperiencePreview && (
        <dialog
          ref={experiencePreviewRef}
          className="template-preview-dialog"
          aria-labelledby="experience-preview-title"
          onClose={() => setShowExperiencePreview(false)}
        >
          <button
            type="button"
            className="template-preview-close"
            autoFocus
            onClick={() => setShowExperiencePreview(false)}
          >
            Close preview
          </button>
          <SelectedTemplate
            className={`template-picker-full-preview experience-color-${selectedColor} experience-theme-${themeMode}`}
            heroImageUrl={heroImagePreviewUrl || undefined}
            data={getExperiencePreviewData()}
            showCreateCta={false}
            onBack={() => setShowExperiencePreview(false)}
          />
          <footer className="template-preview-footer">
            <div>
              <h2 id="experience-preview-title">Your {occasionLabel ? occasionLabel.toLowerCase() : ''} experience</h2>
              <p>
                {isEditingPublished
                  ? 'Review your changes. They go live on your link as soon as you save.'
                  : 'Review your message and design before continuing to payment details.'}
              </p>
            </div>
            {isEditingPublished ? (
              <button type="button" className="template-select-button" onClick={() => void handleSaveChanges()}>
                Save changes
              </button>
            ) : (
              <button type="button" className="template-select-button" onClick={continueToPaymentDetails}>
                Continue to payment details
              </button>
            )}
          </footer>
        </dialog>
      )}

      <LoadingPage isModal isOpen={isSubmitting} />

      {showSuccessModal && (
        <div
          className="experience-success-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowSuccessModal(false);
          }}
        >
          <section
            className="experience-success-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="experience-success-title"
          >
            <button
              type="button"
              className="experience-success-close"
              onClick={() => setShowSuccessModal(false)}
              aria-label="Close success message"
            >
              ×
            </button>

            <div className="success-confetti-art" aria-hidden="true" />
            <h2 id="experience-success-title">
              {isPaymentComplete
                ? 'Your experience is ready to share'
                : isEditingPublished ? 'Your changes are live' : 'Draft saved'}
            </h2>
            <p className="experience-success-copy">
              {isPaymentComplete
                ? 'Payment confirmed. Your experience is live and anyone with this link can view it.'
                : isEditingPublished
                  ? 'Anyone with your link sees the new version now.'
                : 'Your draft is saved privately. You can continue to Paystack checkout from your dashboard whenever you’re ready.'}
            </p>

            <div className="experience-share-row">
              <span className="experience-share-link" title={showsLiveLink ? shareUrl : previewUrl}>
                <span aria-hidden="true">↗</span>
                {showsLiveLink ? shareUrl : previewUrl}
              </span>
              <button
                type="button"
                className="experience-copy-button"
                onClick={handleCopyLink}
                aria-label={linkCopied
                  ? (showsLiveLink ? 'Share link copied' : 'Preview link copied')
                  : (showsLiveLink ? 'Copy share link' : 'Copy preview link')}
              >
                {linkCopied ? '✓' : '▢'}
              </button>
            </div>
            <p className={`experience-copy-status ${copyError ? 'is-error' : ''}`} aria-live="polite">
              {copyError || (linkCopied
                ? (showsLiveLink ? 'Public share link copied' : 'Private preview link copied')
                : (showsLiveLink ? 'Anyone with the link can view this experience' : 'Only you can open this preview'))}
            </p>

            {isEditingPublished ? (
              <button type="button" className="experience-create-new" onClick={() => navigate('/dashboard')}>
                Back to dashboard
              </button>
            ) : (
              <button type="button" className="experience-create-new" onClick={handleCreateAnother}>
                Create A New Experience
              </button>
            )}
            {showsLiveLink ? (
              <button
                type="button"
                className="experience-view-button"
                onClick={() => navigate(`/share/${encodeURIComponent(shareToken)}`)}
                disabled={!shareToken}
              >
                Open share page
              </button>
            ) : (
              <button
                type="button"
                className="experience-view-button"
                onClick={() => navigate(`/experiences/${encodeURIComponent(savedExperienceId)}/preview`)}
                disabled={!savedExperienceId}
              >
                Preview Draft
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

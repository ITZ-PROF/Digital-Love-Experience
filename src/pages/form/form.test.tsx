import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Form from './form';
import { useAuth } from '../../stores/authstore';

const mockNavigate = jest.fn();
let mockLocationState: unknown = null;
let mockPathname = '/form';

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: mockPathname, state: mockLocationState }),
}));

const originalShowModal = HTMLDialogElement.prototype.showModal;
const originalClose = HTMLDialogElement.prototype.close;

beforeEach(() => {
  mockNavigate.mockClear();
  mockLocationState = null;
  mockPathname = '/form';
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
  window.localStorage.clear();
  useAuth.getState().setAuthenticated({
    id: 'creator-id',
    fullName: 'Alex Creator',
    email: 'alex@example.com',
    emailVerifiedAt: '2026-01-01T00:00:00.000Z',
  });
  URL.createObjectURL = jest.fn(() => 'blob:experience-photo');
  URL.revokeObjectURL = jest.fn();
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
});

afterAll(() => {
  if (originalShowModal) {
    HTMLDialogElement.prototype.showModal = originalShowModal;
  } else {
    delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).showModal;
  }
  if (originalClose) {
    HTMLDialogElement.prototype.close = originalClose;
  } else {
    delete (HTMLDialogElement.prototype as Partial<HTMLDialogElement>).close;
  }
});

test('restores the saved form step and values after the form is reopened', () => {
  const firstQueryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const firstRender = render(
    <QueryClientProvider client={firstQueryClient}>
      <Form />
    </QueryClientProvider>
  );

  fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Alex Creator' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'birthday' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByRole('heading', { name: 'Recipient Info' })).toBeInTheDocument();

  firstRender.unmount();

  const nextQueryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={nextQueryClient}>
      <Form />
    </QueryClientProvider>
  );

  expect(screen.getByRole('heading', { name: 'Recipient Info' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Go to step 1: Basic Info' }));
  expect(screen.getByLabelText('Full Name')).toHaveValue('Alex Creator');
});

test('provides direct navigation to home and the dashboard', () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <Form />
    </QueryClientProvider>
  );

  fireEvent.click(screen.getByRole('button', { name: 'Go to home page' }));
  expect(mockNavigate).toHaveBeenLastCalledWith('/');

  fireEvent.click(screen.getByRole('button', { name: 'Go to dashboard' }));
  expect(mockNavigate).toHaveBeenLastCalledWith('/dashboard');
});

test('previews the filled birthday experience before showing payment details', () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <Form />
    </QueryClientProvider>
  );

  fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: 'Alex Creator' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'birthday' } });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));

  fireEvent.change(screen.getByLabelText('Recipient Full Name'), { target: { value: 'Sam Recipient' } });
  fireEvent.change(screen.getByLabelText('Write your heartfelt message'), {
    target: { value: 'Happy birthday, Sam!\n\nWishing you a wonderful year.' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));

  expect(document.querySelector('.template-cards-grid')).toBeInTheDocument();
  const image = new File(['birthday photo'], 'birthday.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('Upload a photo'), {
    target: { files: [image] },
  });
  expect(screen.getByAltText('Selected for Sam Recipient')).toHaveAttribute('src', 'blob:experience-photo');

  fireEvent.click(screen.getByRole('button', { name: 'Green color palette' }));
  fireEvent.click(screen.getByLabelText('Light'));
  fireEvent.click(screen.getByRole('button', { name: /view the full birthday letter template/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Use this template' }));

  fireEvent.click(screen.getByRole('button', { name: 'Go to step 4: Payment Details' }));
  expect(screen.getByRole('button', { name: 'Close preview' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Close preview' }));

  fireEvent.click(screen.getByRole('button', { name: 'Proceed To Preview' }));

  expect(screen.getByRole('heading', { name: 'Happy Birthday, Sam Recipient!' })).toBeInTheDocument();
  const preview = screen.getByRole('dialog', { name: 'Your birthday experience' });
  expect(preview.querySelector('.birthday-template-container')).toHaveClass('experience-color-green', 'experience-theme-light');
  expect(preview.querySelector('.hero-image-frame')).toHaveClass('is-photo');
  expect(preview.querySelector('.hero-image')).toHaveAttribute('alt', 'Birthday photo for Sam Recipient');
  expect(preview.querySelector('.hero-image')).toHaveAttribute('src', 'blob:experience-photo');
  expect(preview).toHaveTextContent(/With all my love,\s*Alex Creator/);
  expect(preview).not.toHaveTextContent('A personal DLE celebration made to honor the people and moments you love.');
  expect(screen.getByText('Happy birthday, Sam!', { selector: '.letter-content p' })).toBeInTheDocument();
  expect(screen.getByText('Wishing you a wonderful year.', { selector: '.letter-content p' })).toBeInTheDocument();
  expect(screen.getByLabelText('A letter for Sam Recipient')).toHaveTextContent('Dear Sam Recipient,');
  expect(screen.getByRole('button', { name: 'Continue to payment details' })).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Continue to payment details' }));
  expect(screen.getByRole('heading', { name: 'Payment Details' })).toBeInTheDocument();
  expect(screen.getByLabelText('Preferred Payment Method')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Preferred Payment Method'), { target: { value: 'momo' } });
  expect(screen.queryByLabelText('Mobile Money Number')).not.toBeInTheDocument();
  expect(screen.getByText(/Paystack collects the required payment details there/i)).toBeInTheDocument();
});

test('returns paid experience to the payment step with its public share link', () => {
  const publicUrl = 'https://digitalloveexperience.netlify.app/share/share-token';
  mockLocationState = {
    paymentReturn: {
      shareUrl: publicUrl,
      experience: {
        id: 'experience-1',
        creatorId: 'creator-1',
        creatorName: 'Alex Creator',
        recipientName: 'Sam Recipient',
        recipientRelationship: null,
        occasion: 'birthday',
        templateKey: 'birthday-template-1',
        heroImagePath: null,
        heartfeltMessage: 'Happy birthday!',
        quoteText: null,
        selectedColor: 'purple',
        themeMode: 'dark',
        paymentPhone: null,
        paymentProvider: 'card',
        isPaymentSimulated: false,
        shareToken: 'share-token',
        status: 'ACTIVE',
        expiresAt: '2026-01-16T00:00:00.000Z',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    },
  };
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <Form />
    </QueryClientProvider>
  );

  expect(screen.getByRole('heading', { name: 'Payment Details' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Your experience is ready to share' })).toBeInTheDocument();
  expect(screen.getByText(publicUrl)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Continue to Paystack' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Open share page' }));
  expect(mockNavigate).toHaveBeenCalledWith('/share/share-token');
});

const STEP_3_DRAFT = {
  activeStep: 3,
  creatorName: 'Alex Creator',
  paymentProvider: '',
  occasion: 'birthday',
  milestone: '',
  recipientName: 'Sam Recipient',
  recipientRelationship: '',
  heartfeltMessage: 'Happy birthday, Sam!',
  letterGreeting: '',
  letterSignoff: '',
  quoteText: '',
  addMusic: false,
  templateKey: '',
  selectedColor: 'purple',
  themeMode: 'dark',
  savedExperienceId: '',
};

function renderForm() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = () => (
    <QueryClientProvider client={queryClient}>
      <Form />
    </QueryClientProvider>
  );
  const utils = render(tree());
  return { ...utils, rerenderForm: () => utils.rerender(tree()) };
}

const templateCardNames = () => screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);

test('step 3 shows three templates and links to the full list for the occasion', () => {
  window.localStorage.setItem('dle.experienceFormDraft.creator-id', JSON.stringify(STEP_3_DRAFT));
  renderForm();

  expect(templateCardNames()).toEqual(['Birthday Letter', 'Elegant', 'Romantic']);
  fireEvent.click(screen.getByRole('button', { name: 'View more templates' }));
  expect(mockNavigate).toHaveBeenCalledWith('/form/templates', { state: { fromForm: true } });
});

test('choosing from the full templates page selects it and keeps it visible on step 3', () => {
  window.localStorage.setItem('dle.experienceFormDraft.creator-id', JSON.stringify(STEP_3_DRAFT));
  mockPathname = '/form/templates';
  mockLocationState = { fromForm: true };
  const { rerenderForm } = renderForm();

  expect(screen.getByRole('heading', { level: 1, name: 'Birthday templates' })).toBeInTheDocument();
  expect(screen.getByText('4 templates')).toBeInTheDocument();
  expect(templateCardNames()).toEqual(['Birthday Letter', 'Elegant', 'Romantic', 'Memory Book']);

  fireEvent.click(screen.getByRole('button', { name: /view the full memory book template/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Use this template' }));
  expect(mockNavigate).toHaveBeenCalledWith(-1);

  // The router takes the creator back to /form; the picker now includes their choice.
  mockPathname = '/form';
  rerenderForm();
  expect(templateCardNames()).toEqual(['Birthday Letter', 'Elegant', 'Memory Book']);
  expect(screen.getByText('Selected')).toBeInTheDocument();
  expect(JSON.parse(window.localStorage.getItem('dle.experienceFormDraft.creator-id') ?? '{}').templateKey)
    .toBe('birthday-memory-book');
});

test('a direct visit to the templates page goes back to the form without leaving the app', () => {
  mockPathname = '/form/templates';
  renderForm();

  expect(screen.getByText(/choose an occasion in your experience first/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /back to your experience/i }));
  expect(mockNavigate).toHaveBeenCalledWith('/form', { replace: true });
});

test('Christmas shows its own templates and skips the birthday-only questions', () => {
  window.localStorage.setItem('dle.experienceFormDraft.creator-id', JSON.stringify({
    ...STEP_3_DRAFT,
    occasion: 'christmas',
  }));
  renderForm();

  expect(templateCardNames()).toEqual(['Christmas Eve', 'Paper Winter']);
  expect(screen.getByText('Choose a christmas template')).toBeInTheDocument();
  // No Christmas track yet, so the music question is left out.
  expect(screen.queryByText('Add background music?')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Go to step 2: Recipient Info' }));
  expect(screen.queryByLabelText(/Milestone/)).not.toBeInTheDocument();
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import Form from './form';
import { useAuth } from '../../stores/authstore';
import type { Experience } from '../../services/experience.service';

const mockNavigate = jest.fn();
const mockSaveDraft = jest.fn();
const mockStartPayment = jest.fn();
const mockUpdate = jest.fn();
const mockRefetch = jest.fn();
let mockLoaded: { data?: Experience; isPending: boolean; error: unknown } = { isPending: true, error: null };

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: '/form', search: '?edit=exp-1', state: null }),
}));

jest.mock('../../hooks/use-experiences', () => ({
  useSaveExperienceDraft: () => ({ mutateAsync: mockSaveDraft }),
  useStartExperiencePayment: () => ({ mutateAsync: mockStartPayment }),
  useUpdateExperience: () => ({ mutateAsync: mockUpdate }),
  useExperience: () => ({ ...mockLoaded, refetch: mockRefetch }),
}));

const savedExperience = (overrides: Partial<Experience> = {}): Experience => ({
  id: 'exp-1',
  creatorId: 'creator-id',
  creatorName: 'Alex Creator',
  recipientName: 'Sam Recipient',
  recipientRelationship: null,
  occasion: 'birthday',
  milestone: null,
  togetherSince: null,
  templateKey: 'birthday-template-1',
  heroImagePath: 'creator-id/hero.jpg',
  heroImageUrl: 'https://storage.example/hero.jpg',
  galleryImagePaths: [],
  galleryImageUrls: [],
  heartfeltMessage: 'Happy birthday, Sam!',
  letterGreeting: null,
  letterSignoff: null,
  quoteText: null,
  musicKey: null,
  selectedColor: 'purple',
  themeMode: 'dark',
  paymentPhone: null,
  paymentProvider: 'card',
  isPaymentSimulated: false,
  shareToken: 'share-token-1',
  status: 'ACTIVE',
  expiresAt: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  ...overrides,
} as Experience);

beforeEach(() => {
  [mockNavigate, mockSaveDraft, mockStartPayment, mockUpdate, mockRefetch].forEach((mock) => mock.mockReset());
  window.localStorage.clear();
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
  HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); };
  useAuth.getState().setAuthenticated({
    id: 'creator-id',
    fullName: 'Alex Creator',
    email: 'alex@example.com',
    emailVerifiedAt: '2026-01-01T00:00:00.000Z',
  });
});

const click = async (name: string) => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
};

test('a published experience opens filled in, with its recipient and occasion locked', () => {
  mockLoaded = { data: savedExperience(), isPending: false, error: null };
  render(<Form />);

  expect(screen.getByText('Editing your published experience')).toBeInTheDocument();
  expect(screen.getByText('Editing a published experience')).toBeInTheDocument();
  expect(screen.getByLabelText('Full Name')).toHaveValue('Alex Creator');
  expect(screen.getByRole('combobox')).toBeDisabled();

  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByLabelText('Recipient Full Name')).toHaveValue('Sam Recipient');
  expect(screen.getByLabelText('Recipient Full Name')).toBeDisabled();
  expect(screen.getByLabelText('Write your heartfelt message')).toHaveValue('Happy birthday, Sam!');
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Current photo')).toBeInTheDocument();
  expect(screen.getByAltText('Selected for Sam Recipient')).toHaveAttribute('src', 'https://storage.example/hero.jpg');
});

test('saving a published experience updates it in place and keeps its share link', async () => {
  mockLoaded = { data: savedExperience(), isPending: false, error: null };
  mockUpdate.mockResolvedValueOnce(savedExperience({ heartfeltMessage: 'Happy birthday, dear Sam!' }));
  render(<Form />);

  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.change(screen.getByLabelText('Write your heartfelt message'), {
    target: { value: 'Happy birthday, dear Sam!' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  // Three steps: the payment step is already done.
  expect(screen.queryByText('Payment Details')).not.toBeInTheDocument();
  await click('Proceed To Preview');
  await click('Save changes');

  expect(mockSaveDraft).not.toHaveBeenCalled();
  expect(mockStartPayment).not.toHaveBeenCalled();
  expect(mockUpdate).toHaveBeenCalledTimes(1);
  const [{ id, draft, heroImage }] = mockUpdate.mock.calls[0];
  expect(id).toBe('exp-1');
  expect(draft.heartfeltMessage).toBe('Happy birthday, dear Sam!');
  expect(draft.recipientName).toBe('Sam Recipient');
  expect(heroImage).toEqual({ storedPath: 'creator-id/hero.jpg' });
  expect(screen.getByRole('heading', { name: 'Your changes are live' })).toBeInTheDocument();
  expect(screen.getAllByText(/share-token-1/).length).toBeGreaterThan(0);
});

test('a draft continues to checkout on the same experience instead of a new copy', async () => {
  mockLoaded = { data: savedExperience({ status: 'DRAFT', shareToken: null }), isPending: false, error: null };
  mockUpdate.mockResolvedValueOnce(savedExperience({ status: 'DRAFT', shareToken: null }));
  mockStartPayment.mockResolvedValueOnce(undefined);
  render(<Form />);

  expect(screen.getByText('Editing your saved draft')).toBeInTheDocument();
  expect(screen.getByRole('combobox')).not.toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByLabelText('Recipient Full Name')).not.toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await click('Proceed To Preview');
  await click('Continue to payment details');
  await click('Continue to Paystack');

  expect(mockSaveDraft).not.toHaveBeenCalled();
  expect(mockUpdate).toHaveBeenCalledTimes(1);
  expect(mockStartPayment).toHaveBeenCalledWith('exp-1');
});

test('an experience paid for before keeps its recipient and occasion while it is paid for again', () => {
  mockLoaded = {
    data: savedExperience({ status: 'PENDING_PAYMENT', activatedAt: '2026-11-01T00:00:00.000Z' }),
    isPending: false,
    error: null,
  };
  render(<Form />);

  expect(screen.getByText('This experience was paid for before')).toBeInTheDocument();
  expect(screen.getByRole('combobox')).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByLabelText('Recipient Full Name')).toBeDisabled();
});

test('an expired experience cannot be opened for editing', () => {
  mockLoaded = { data: savedExperience({ status: 'EXPIRED' }), isPending: false, error: null };
  render(<Form />);

  expect(screen.getByRole('heading', { name: 'This experience has expired' })).toBeInTheDocument();
  expect(screen.getByText('Expired experiences can no longer be edited.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back to your experiences' }));
  expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
});

test('a failed load offers to try again', () => {
  mockLoaded = { data: undefined, isPending: false, error: new Error('Network down') };
  render(<Form />);

  expect(screen.getByRole('alert')).toHaveTextContent('We could not open this experience for editing');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(mockRefetch).toHaveBeenCalled();
});

test('a live experience whose payment was only simulated still goes through checkout', async () => {
  mockLoaded = { data: savedExperience({ isPaymentSimulated: true }), isPending: false, error: null };
  mockUpdate.mockResolvedValueOnce(savedExperience({ isPaymentSimulated: true }));
  render(<Form />);

  expect(screen.getByText('Editing your saved draft')).toBeInTheDocument();
  expect(screen.getByRole('combobox')).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  await click('Proceed To Preview');
  expect(screen.getByRole('button', { name: 'Continue to payment details' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
});

test('a saved photo without a working link can still be removed, and the templates page keeps the edit', () => {
  mockLoaded = { data: savedExperience({ heroImageUrl: undefined }), isPending: false, error: null };
  render(<Form />);

  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  fireEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByText('Current photo')).toBeInTheDocument();
  expect(screen.queryByAltText('Selected for Sam Recipient')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
  expect(screen.queryByText('Current photo')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'View more templates' }));
  expect(mockNavigate).toHaveBeenCalledWith('/form/templates?edit=exp-1', { state: { fromForm: true } });
});

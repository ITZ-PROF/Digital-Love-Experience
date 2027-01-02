import { act, fireEvent, render, screen } from '@testing-library/react';
import Form from './form';
import { useAuth } from '../../stores/authstore';

const mockSaveDraft = jest.fn();
const mockStartPayment = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: '/form', state: null }),
}));

jest.mock('../../hooks/use-experiences', () => ({
  useSaveExperienceDraft: () => ({ mutateAsync: mockSaveDraft }),
  useStartExperiencePayment: () => ({ mutateAsync: mockStartPayment }),
  useUpdateExperience: () => ({ mutateAsync: jest.fn() }),
  useExperience: () => ({ data: undefined, isPending: false, error: null, refetch: jest.fn() }),
}));

/** A finished form, on the payment step. */
const PAYMENT_STEP_DRAFT = {
  activeStep: 4,
  creatorName: 'Alex Creator',
  paymentProvider: 'card',
  occasion: 'birthday',
  milestone: '',
  recipientName: 'Sam Recipient',
  recipientRelationship: '',
  heartfeltMessage: 'Happy birthday, Sam!',
  letterGreeting: '',
  letterSignoff: '',
  quoteText: '',
  addMusic: false,
  templateKey: 'birthday-template-1',
  selectedColor: 'purple',
  themeMode: 'dark',
  savedExperienceId: '',
};

const alreadyPaid = Object.assign(new Error('This experience has already been paid for.'), {
  isAxiosError: true,
  response: { status: 409, data: { code: 'EXPERIENCE_ALREADY_PAID', message: 'This experience has already been paid for.' } },
});

beforeEach(() => {
  mockSaveDraft.mockReset();
  mockStartPayment.mockReset();
  window.localStorage.clear();
  // jsdom has no <dialog> support (the loading overlay uses one).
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

test('saving again with no changes reuses the draft; changed details are saved anew', async () => {
  mockSaveDraft.mockResolvedValueOnce({ id: 'first' }).mockResolvedValueOnce({ id: 'second' });
  window.localStorage.setItem('dle.experienceFormDraft.creator-id', JSON.stringify(PAYMENT_STEP_DRAFT));
  render(<Form />);

  await click('Save Draft');
  await click('Close success message');
  await click('Save Draft');
  expect(mockSaveDraft).toHaveBeenCalledTimes(1);
  await click('Close success message');

  fireEvent.change(screen.getByLabelText('Preferred Payment Method'), { target: { value: 'momo' } });
  await click('Save Draft');
  expect(mockSaveDraft).toHaveBeenCalledTimes(2);
  expect(mockSaveDraft.mock.calls[1][0].draft.paymentProvider).toBe('momo');
});

test('a remembered experience from an older visit is not reused for checkout', async () => {
  mockSaveDraft.mockResolvedValueOnce({ id: 'fresh' });
  mockStartPayment.mockResolvedValueOnce(undefined);
  // Saved before the form recorded what each saved experience contained.
  window.localStorage.setItem('dle.experienceFormDraft.creator-id', JSON.stringify({
    ...PAYMENT_STEP_DRAFT,
    savedExperienceId: 'paid-long-ago',
  }));
  render(<Form />);

  await click('Continue to Paystack');
  expect(mockSaveDraft).toHaveBeenCalledTimes(1);
  expect(mockStartPayment).toHaveBeenCalledWith('fresh');
});

test('when the saved experience turns out to be paid already, checkout starts for a new one', async () => {
  mockSaveDraft.mockResolvedValueOnce({ id: 'paid' }).mockResolvedValueOnce({ id: 'fresh' });
  mockStartPayment.mockRejectedValueOnce(alreadyPaid).mockResolvedValueOnce(undefined);
  window.localStorage.setItem('dle.experienceFormDraft.creator-id', JSON.stringify(PAYMENT_STEP_DRAFT));
  render(<Form />);

  await click('Continue to Paystack');
  expect(mockStartPayment.mock.calls).toEqual([['paid'], ['fresh']]);
  expect(mockSaveDraft).toHaveBeenCalledTimes(2);
  expect(screen.queryByText(/already been paid/i)).not.toBeInTheDocument();
});

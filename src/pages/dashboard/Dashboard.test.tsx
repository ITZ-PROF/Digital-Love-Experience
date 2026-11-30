import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Dashboard from './Dashboard';
import { useAuth } from '../../stores/authstore';
import * as experienceService from '../../services/experience.service';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode; [key: string]: unknown }) =>
    require('react').createElement('a', { href: to, ...props }, children),
  useNavigate: () => mockNavigate,
}));

jest.mock('../../services/auth.service', () => ({
  logoutUser: jest.fn().mockResolvedValue({ status: 'success', message: 'Signed out' }),
}));

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <Dashboard />
    </QueryClientProvider>
  );
}

const activeExperience: experienceService.Experience = {
  id: 'exp-active',
  creatorId: 'creator-id',
  creatorName: 'Alex',
  recipientName: 'Sam',
  recipientRelationship: 'Partner',
  occasion: 'birthday',
  templateKey: 'birthday-template-1',
  heroImagePath: 'creator-id/photo.jpg',
  heroImageUrl: 'https://images.example/photo.jpg',
  heartfeltMessage: 'Happy birthday!',
  quoteText: null,
  selectedColor: 'purple',
  themeMode: 'dark',
  paymentPhone: null,
  paymentProvider: 'momo',
  isPaymentSimulated: false,
  shareToken: 'share-token-123',
  status: 'ACTIVE',
  expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-11-30T10:00:00.000Z',
};

const draftExperience: experienceService.Experience = {
  ...activeExperience,
  id: 'exp-draft',
  recipientName: 'Jamie',
  shareToken: null,
  status: 'DRAFT',
  expiresAt: null,
};

const expiredExperience: experienceService.Experience = {
  ...activeExperience,
  id: 'exp-expired',
  recipientName: 'Taylor',
  status: 'EXPIRED',
  expiresAt: '2026-11-01T10:00:00.000Z',
};

beforeEach(() => {
  mockNavigate.mockClear();
  jest.restoreAllMocks();
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  useAuth.getState().setAuthenticated({
    id: 'creator-id',
    fullName: 'Alex Creator',
    email: 'alex@example.com',
    emailVerifiedAt: '2026-01-01T00:00:00.000Z',
  });
});

test('places Create Experience on the main navbar like the landing page', async () => {
  jest.spyOn(experienceService, 'listExperienceDrafts').mockResolvedValue([]);

  renderDashboard();

  const nav = await screen.findByRole('navigation', { name: 'Main navigation' });
  expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
  expect(within(nav).getByRole('link', { name: 'Samples' })).toHaveAttribute('href', '/birthday');
  expect(within(nav).getByRole('link', { name: 'Pricing' })).toHaveAttribute('href', '/pricing');
  expect(within(nav).getByRole('link', { name: 'Contact Us' })).toHaveAttribute('href', '/contact');

  const createBtn = within(nav).getByRole('button', { name: 'Create Experience' });
  expect(createBtn).toHaveClass('btn-primary');
  fireEvent.click(createBtn);
  expect(mockNavigate).toHaveBeenCalledWith('/form');
});

test('shows expiry details, shares active experiences, and deletes experiences', async () => {
  const listSpy = jest.spyOn(experienceService, 'listExperienceDrafts')
    .mockResolvedValueOnce([activeExperience, draftExperience, expiredExperience])
    .mockResolvedValueOnce([draftExperience, expiredExperience]);
  const deleteSpy = jest.spyOn(experienceService, 'deleteExperience').mockResolvedValue(undefined);
  jest.spyOn(window, 'confirm').mockReturnValue(true);

  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });

  renderDashboard();

  expect(await screen.findByText(/15 days remaining/i)).toBeInTheDocument();
  expect(screen.getByText('Lasts 15 days after payment')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Share experience' }));
  await waitFor(() => {
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/share/share-token-123`);
  });
  expect(await screen.findByText('Share link copied.')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Delete Birthday experience for Sam' }));
  await waitFor(() => {
    expect(deleteSpy).toHaveBeenCalledWith('exp-active');
  });
  await waitFor(() => {
    expect(listSpy).toHaveBeenCalledTimes(2);
  });
  expect(screen.queryByText('For Sam')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Expired Experiences/i }));
  expect(await screen.findByText('For Taylor')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Delete Birthday experience for Taylor' })).toBeInTheDocument();
});

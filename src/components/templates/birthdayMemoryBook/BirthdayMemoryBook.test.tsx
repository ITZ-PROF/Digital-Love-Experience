import { fireEvent, render, screen } from '@testing-library/react';
import BirthdayMemoryBook, { buildMemoryBookPages } from './BirthdayMemoryBook';
import { SAMPLE_DATA } from '../birthdaytemplate1/BirthdayTemplate1';

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}));

const photos = [1, 2, 3].map((n) => ({ url: `https://example.com/${n}.jpg`, alt: `Memory ${n}` }));

test('pairs each paragraph with a photo and gathers leftover photos into a collage page', () => {
  const pages = buildMemoryBookPages({
    ...SAMPLE_DATA,
    letterParagraphs: ['First', 'Second'],
    galleryImages: photos,
  });

  expect(pages.map((page) => page.kind)).toEqual(['opening', 'message', 'message', 'collage', 'closing']);
  expect(pages[1]).toMatchObject({ kind: 'message', text: 'First', photo: photos[0] });
  expect(pages[3]).toMatchObject({ kind: 'collage', photos: [photos[2]] });
});

test('turns pages with the buttons, the page dots and the arrow keys', () => {
  render(
    <BirthdayMemoryBook
      data={{ letterParagraphs: ['First page of the message.', 'Second page.'], letterSignoff: 'Love,', senderName: 'Kojo' }}
      showCreateCta={false}
    />
  );

  expect(screen.getByText('Page 1 of 4')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

  fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByText('Page 2 of 4')).toBeInTheDocument();
  expect(screen.getByText('First page of the message.')).toBeInTheDocument();

  fireEvent.keyDown(screen.getByRole('button', { name: 'Next page' }), { key: 'ArrowRight' });
  expect(screen.getByText('Second page.')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Go to page 4' }));
  expect(screen.getByText('Love,')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Go to page 4' })).toHaveAttribute('aria-current', 'page');

  fireEvent.keyDown(screen.getByRole('button', { name: 'Previous page' }), { key: 'ArrowLeft' });
  expect(screen.getByText('Page 3 of 4')).toBeInTheDocument();
});

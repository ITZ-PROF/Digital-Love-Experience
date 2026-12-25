import { fireEvent, render, screen } from '@testing-library/react';
import { getOccasionConfig, isTemplateKeyForOccasion, OCCASION_CONFIGS } from './occasionConfig';
import { getOccasionTemplate, getOccasionTemplates } from './occasionTemplates';
import { CHRISTMAS_TEMPLATES } from '../components/templates/christmas/christmasTemplates';
import { christmasCountdown } from '../components/templates/christmas/ChristmasEve';
import BirthdayReveal from '../components/templates/birthdaytemplate1/BirthdayReveal';
import { toBirthdayTemplateData } from '../utils/experienceTemplateData';
import { toMusicKey } from '../utils/occasionMusic';
import { validateExperienceFormStep, ExperienceFormValues } from '../pages/form/formValidation';

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}));

test('every occasion registers exactly the templates its keys list', () => {
  OCCASION_CONFIGS.forEach((config) => {
    expect(getOccasionTemplates(config.id).map((template) => template.id)).toEqual([...config.templateKeys]);
  });
  expect(getOccasionConfig('CHRISTMAS')?.label).toBe('Christmas');
});

test('a template only opens for its own occasion', () => {
  expect(getOccasionTemplate('christmas', 'christmas-eve')?.name).toBe('Christmas Eve');
  expect(getOccasionTemplate('christmas', 'birthday-elegant')).toBeUndefined();
  expect(getOccasionTemplate('birthday', 'christmas-eve')).toBeUndefined();
  expect(isTemplateKeyForOccasion('christmas', 'christmas-eve')).toBe(true);
  expect(isTemplateKeyForOccasion('birthday', 'christmas-eve')).toBe(false);
  expect(isTemplateKeyForOccasion('wedding', 'christmas-eve')).toBe(false);
});

test('Christmas experiences get Christmas wording and ignore a milestone', () => {
  const data = toBirthdayTemplateData({
    recipientName: 'Ama',
    creatorName: 'Kojo',
    occasion: 'christmas',
    milestone: 'Thirty years',
    heartfeltMessage: 'Merry Christmas!',
    quoteText: null,
    createdAt: '2026-12-15T10:00:00.000Z',
  });
  expect(data.title).toBe('Merry Christmas, Ama!');
  expect(data.occasionLabel).toBe('SEASON’S GREETINGS');
});

test('Christmas has no music track yet, so music is never saved for it', () => {
  expect(toMusicKey(true, 'christmas')).toBe('');
  expect(toMusicKey(true, 'birthday')).toBe('birthday');
});

test('the form accepts Christmas with a Christmas template only', () => {
  const values: ExperienceFormValues = {
    creatorName: 'Kojo',
    occasion: 'christmas',
    milestone: '',
    recipientName: 'Ama',
    recipientRelationship: '',
    heartfeltMessage: 'Merry Christmas!',
    letterGreeting: '',
    letterSignoff: '',
    quoteText: '',
    templateKey: 'christmas-eve',
    selectedColor: 'green',
    themeMode: 'light',
    heroImageFile: null,
    galleryImageFiles: [],
    paymentProvider: '',
  };
  expect(validateExperienceFormStep(1, values)).toEqual({});
  expect(validateExperienceFormStep(3, values)).toEqual({});
  expect(validateExperienceFormStep(3, { ...values, templateKey: 'birthday-template-1' }).templateKey)
    .toBe('Preview and select a christmas template to continue.');
  expect(validateExperienceFormStep(1, { ...values, occasion: '' }).occasion).toBe('Select an occasion to continue.');
});

test('Christmas Eve shows the real details over the Christmas sample, under falling snow', () => {
  const { component: ChristmasEve } = CHRISTMAS_TEMPLATES[0];
  const { container } = render(
    <ChristmasEve
      data={{
        recipientName: 'Ama',
        senderName: 'Kojo',
        title: 'Merry Christmas, Ama!',
        // Unset fields keep the Christmas sample instead of falling back to birthday content.
        heroImageUrl: undefined,
        letterParagraphs: ['You make every day brighter.'],
        galleryImages: [],
      }}
      showCreateCta={false}
    />
  );

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Merry Christmas,\s*Ama!/);
  expect(screen.getByText('SEASON’S GREETINGS')).toBeInTheDocument();
  expect(screen.getByText('You make every day brighter.')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: /Christmas tree/ })).toBeInTheDocument();
  // The postcard is addressed to the recipient from the sender.
  expect(container.querySelector('.xmas-address')).toHaveTextContent(/To\s*Ama\s*From\s*Kojo/);
  // No photos, no presents section.
  expect(screen.queryByText('Under the tree')).not.toBeInTheDocument();
  expect(container.querySelector('.christmas-snow')).toHaveAttribute('aria-hidden', 'true');
});

test('photos arrive wrapped as presents and unwrap one at a time or all together', () => {
  const { component: ChristmasEve } = CHRISTMAS_TEMPLATES[0];
  render(
    <ChristmasEve
      data={{
        galleryImages: [
          { url: 'one.jpg', alt: 'First photo' },
          { url: 'two.jpg', alt: 'Second photo' },
        ],
      }}
      showCreateCta={false}
    />
  );

  expect(screen.getByRole('heading', { name: '2 presents for you' })).toBeInTheDocument();
  expect(screen.queryByRole('img', { name: 'First photo' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Unwrap present 1 of 2' }));
  expect(screen.getByRole('img', { name: 'First photo' })).toBeInTheDocument();
  expect(screen.queryByRole('img', { name: 'Second photo' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Unwrap present 1 of 2' })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Unwrap them all' }));
  expect(screen.getByRole('img', { name: 'Second photo' })).toBeInTheDocument();
  expect(screen.getByText('All unwrapped. Merry Christmas!')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Unwrap them all' })).not.toBeInTheDocument();
});

test('the countdown counts sleeps through December and stops after Christmas Day', () => {
  expect(christmasCountdown(new Date(2026, 11, 16))).toBe('9 sleeps until Christmas');
  expect(christmasCountdown(new Date(2026, 11, 24))).toBe('1 more sleep until Christmas');
  expect(christmasCountdown(new Date(2026, 11, 25))).toBe('It’s Christmas Day!');
  expect(christmasCountdown(new Date(2026, 11, 26))).toBeNull();
  expect(christmasCountdown(new Date(2026, 10, 30))).toBeNull();
});

test('Christmas opens like a sealed letter addressed to the recipient', () => {
  const onOpen = jest.fn();
  const { container } = render(
    <BirthdayReveal occasion="christmas" recipientName="Ama" onOpen={onOpen}><p>Experience</p></BirthdayReveal>
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Merry Christmas');
  expect(screen.getByText('A Christmas Surprise')).toBeInTheDocument();
  expect(screen.getByText('For Ama')).toBeInTheDocument();
  expect(container.querySelector('.reveal-gift')).not.toBeInTheDocument();

  // Tapping the envelope itself opens it, the same as the button.
  fireEvent.click(container.querySelector('.reveal-envelope') as Element);
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(container.querySelector('.birthday-reveal-root')).toHaveAttribute('data-phase', 'unwrapping');
  expect(screen.getByRole('button', { name: 'Open Your Letter' })).toBeDisabled();
});

test('the opening screen keeps Make A Wish for birthdays', () => {
  render(<BirthdayReveal occasion="birthday"><p>Experience</p></BirthdayReveal>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Make A\s*Wish/);
});

test('Paper Winter hangs the greeting on a sign with the name on a paper banner', () => {
  const PaperWinter = CHRISTMAS_TEMPLATES.find((template) => template.id === 'christmas-paper-winter')!.component;
  const { container } = render(
    <PaperWinter
      data={{
        recipientName: 'Ama',
        senderName: 'Kojo',
        title: 'Merry Christmas, Ama!',
        heroImageUrl: undefined,
        letterParagraphs: ['You make every day brighter.'],
        galleryImages: [{ url: 'one.jpg', alt: 'First photo' }],
      }}
      showCreateCta={false}
    />
  );

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Merry Christmas\s*Ama!/);
  expect(container.querySelector('.pw-banner')).toHaveTextContent('Ama!');
  expect(screen.getByText('You make every day brighter.')).toBeInTheDocument();
  expect(screen.getByText(/A little Christmas magic from/)).toHaveTextContent('Kojo');
  expect(screen.getByRole('heading', { name: 'Snowy memories' })).toBeInTheDocument();
  expect(container.querySelector('.christmas-snow')).toHaveAttribute('aria-hidden', 'true');
});

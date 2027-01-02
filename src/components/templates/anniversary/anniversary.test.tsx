import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ANNIVERSARY_TEMPLATES } from './anniversaryTemplates';
import {
  getTogetherSpan,
  getTogetherYears,
  milestoneFromLabel,
  parseTogetherSince,
} from './togetherTime';
import BirthdayReveal from '../birthdaytemplate1/BirthdayReveal';
import TemplateProductPreview from '../birthdaytemplate1/TemplateProductPreview';
import { getOccasionConfig, ANNIVERSARY_TEMPLATE_KEYS } from '../../../occasions/occasionConfig';
import { getOccasionTemplate } from '../../../occasions/occasionTemplates';
import { toBirthdayTemplateData } from '../../../utils/experienceTemplateData';
import { toMusicKey } from '../../../utils/occasionMusic';
import { ExperienceFormValues, validateExperienceFormStep } from '../../../pages/form/formValidation';

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}));

const template = (id: string) => ANNIVERSARY_TEMPLATES.find((option) => option.id === id)!.component;

const REAL_DETAILS = {
  recipientName: 'Ama',
  senderName: 'Kojo',
  title: 'Happy Anniversary, Ama!',
  occasionLabel: 'CELEBRATING FIVE YEARS',
  heroImageUrl: undefined,
  letterParagraphs: ['Five years, and I would choose you again.'],
  letterSignoff: 'Yours,',
};

test('the anniversary occasion asks for a milestone and the date, and has its three templates', () => {
  const config = getOccasionConfig('anniversary');
  expect(config?.label).toBe('Anniversary');
  expect(config?.hasMilestone).toBe(true);
  expect(config?.hasTogetherSince).toBe(true);
  expect(ANNIVERSARY_TEMPLATES.map((option) => option.id)).toEqual([...ANNIVERSARY_TEMPLATE_KEYS]);
  expect(getOccasionTemplate('anniversary', 'anniversary-stars')?.name).toBe('Written in Our Stars');
  expect(getOccasionTemplate('birthday', 'anniversary-rewind')).toBeUndefined();
  // No anniversary track yet, so the music question stays hidden and nothing is saved.
  expect(toMusicKey(true, 'anniversary')).toBe('');
});

test('anniversary experiences carry the together-since date, and never the sample one', () => {
  const base = {
    recipientName: 'Ama',
    creatorName: 'Kojo',
    occasion: 'anniversary',
    milestone: 'Five years',
    heartfeltMessage: 'Five years!',
    quoteText: null,
    createdAt: '2026-12-15T10:00:00.000Z',
  };
  const dated = toBirthdayTemplateData({ ...base, togetherSince: '2021-02-14T00:00:00.000Z' });
  expect(dated.title).toBe('Happy Anniversary, Ama!');
  expect(dated.occasionLabel).toBe('CELEBRATING FIVE YEARS');
  expect(dated.togetherSince).toBe('2021-02-14');
  // '' (not undefined) so the template's sample date can't fill in for it.
  expect(toBirthdayTemplateData({ ...base, togetherSince: null }).togetherSince).toBe('');
});

test('time together counts years, days since the anniversary and the day number', () => {
  const since = parseTogetherSince('2021-02-14')!;
  const span = getTogetherSpan(since, new Date(2026, 5, 1, 9, 41, 22));
  expect(span).toMatchObject({ years: 5, days: 107, hours: 9, minutes: 41, seconds: 22 });
  expect(span.dayNumber).toBe(span.totalDays + 1);
  expect(getTogetherSpan(since, new Date(2026, 1, 14, 8)).isAnniversaryToday).toBe(true);
  expect(getTogetherSpan(since, new Date(2021, 1, 14, 8))).toMatchObject({ years: 0, totalDays: 0, dayNumber: 1, isAnniversaryToday: false });
  expect(getTogetherYears(since, new Date(2023, 5, 1))).toEqual([2023, 2022, 2021]);
  // A leap-day couple celebrates on 28 February in other years.
  expect(getTogetherSpan(parseTogetherSince('2020-02-29')!, new Date(2021, 1, 28, 12)).years).toBe(1);
});

test('only a real, past date counts; the milestone stands in without one', () => {
  expect(parseTogetherSince('')).toBeNull();
  expect(parseTogetherSince('2021-02-30')).toBeNull();
  expect(parseTogetherSince('2999-01-01')).toBeNull();
  // A creator ahead of the reader's time zone can pick the reader's tomorrow: it is still Day 1.
  const tomorrow = parseTogetherSince('2027-01-02', new Date(2026, 11, 31, 21))!;
  expect(tomorrow).not.toBeNull();
  expect(getTogetherSpan(tomorrow, new Date(2026, 11, 31, 21))).toMatchObject({ years: 0, totalDays: 0, dayNumber: 1 });
  expect(parseTogetherSince('2027-01-05', new Date(2026, 11, 31, 21))).toBeNull();
  expect(milestoneFromLabel('CELEBRATING FIVE YEARS')).toBe('Five years');
  expect(milestoneFromLabel('OUR LOVE STORY')).toBeNull();
});

test('the form checks the together-since date', () => {
  const values: ExperienceFormValues = {
    creatorName: 'Kojo',
    occasion: 'anniversary',
    milestone: 'Five years',
    togetherSince: '2021-02-14',
    recipientName: 'Ama',
    recipientRelationship: '',
    heartfeltMessage: 'Five years!',
    letterGreeting: '',
    letterSignoff: '',
    quoteText: '',
    templateKey: 'anniversary-two-lines',
    selectedColor: 'purple',
    themeMode: 'dark',
    heroImageFile: null,
    galleryImageFiles: [],
    paymentProvider: '',
  };
  expect(validateExperienceFormStep(2, values)).toEqual({});
  expect(validateExperienceFormStep(2, { ...values, togetherSince: '' })).toEqual({});
  expect(validateExperienceFormStep(2, { ...values, togetherSince: '2021-02-30' }).togetherSince).toBe('Enter a valid date.');
  expect(validateExperienceFormStep(2, { ...values, togetherSince: '2999-01-01' }).togetherSince)
    .toBe('Choose a date that is not in the future.');
  expect(validateExperienceFormStep(3, values)).toEqual({});
  expect(validateExperienceFormStep(3, { ...values, templateKey: 'christmas-eve' }).templateKey)
    .toBe('Preview and select an anniversary template to continue.');
});

test.each(ANNIVERSARY_TEMPLATES.map((option) => [option.name, option] as const))(
  '%s shows the real details over the anniversary sample',
  (_name, { component: Template }) => {
    render(<Template data={{ ...REAL_DETAILS, togetherSince: '2021-02-14', galleryImages: [] }} showCreateCta={false} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Happy Anniversary,\s*Ama!/);
    expect(screen.getByText('CELEBRATING FIVE YEARS')).toBeInTheDocument();
    expect(screen.getByText('Five years, and I would choose you again.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'A letter for Ama' })).toHaveTextContent('Kojo');
    expect(screen.getByRole('img', { name: /golden rings/ })).toBeInTheDocument();
  }
);

test('Rewind counts the time together and rewinds to Day 1', () => {
  const Rewind = template('anniversary-rewind');
  const { container } = render(
    <Rewind
      data={{ ...REAL_DETAILS, togetherSince: '2021-02-14', galleryImages: [{ url: 'one.jpg', alt: 'First photo' }] }}
      showCreateCta={false}
    />
  );
  // Every counter is the same count: whole days from the date to today.
  const days = getTogetherSpan(parseTogetherSince('2021-02-14')!).totalDays;
  expect(container.querySelector('.ar-clock-value')).toHaveTextContent(`${days.toLocaleString()} days`);
  expect(container.querySelector('.ar-clock-value')).not.toHaveTextContent(/year/);
  expect(container.querySelector('.ar-odometer')).toHaveTextContent(`${days.toLocaleString()}Days`);
  expect(screen.getByText(`${days.toLocaleString()} days together, rewinding to the very first.`)).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'First photo' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'A letter for Ama' })).toHaveTextContent(/It all started on/);
  expect(screen.getByRole('heading', { name: `Here’s to ${(days + 1).toLocaleString()} days` })).toBeInTheDocument();
});

test('Rewind without a date or photos shows the milestone and one slate where it began', () => {
  const Rewind = template('anniversary-rewind');
  const { container } = render(<Rewind data={{ ...REAL_DETAILS, togetherSince: '', galleryImages: [] }} showCreateCta={false} />);
  expect(container.querySelector('.ar-clock')).toHaveTextContent('Five years');
  expect(container.querySelector('.ar-clock-ticker')).not.toBeInTheDocument();
  expect(screen.getByText('Where it began')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Here’s to every day still to come' })).toBeInTheDocument();
});

test('Written in Our Stars: join the stars one by one to open the letter', () => {
  const Stars = template('anniversary-stars');
  const { container } = render(
    <Stars
      data={{ ...REAL_DETAILS, togetherSince: '2021-02-14', galleryImages: [{ url: 'one.jpg', alt: 'Our first date' }] }}
      showCreateCta={false}
    />
  );
  const letter = screen.getByRole('region', { name: 'A letter for Ama' });
  expect(letter).toHaveClass('is-sealed');
  expect(screen.getByText('Tap the glowing star to begin.')).toBeInTheDocument();
  // Only the next star can be pressed.
  expect(screen.getByRole('button', { name: 'Star 2 of 8' })).toBeDisabled();

  fireEvent.click(screen.getByRole('button', { name: 'Star 1 of 8, a memory' }));
  expect(screen.getByRole('img', { name: 'Our first date' })).toBeInTheDocument();
  expect(screen.getByText('1 of 8 stars joined. Tap the next glowing star.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Star 2 of 8' })).toBeEnabled();

  fireEvent.click(screen.getByRole('button', { name: 'Join them all' }));
  expect(screen.getByText('All 8 stars joined. Your letter is open.')).toBeInTheDocument();
  expect(letter).toHaveClass('is-open');
  expect(container.querySelector('.st-sky')).toHaveClass('is-complete');
  expect(screen.queryByRole('button', { name: 'Join them all' })).not.toBeInTheDocument();
});

test('Two Lines crosses on the day they met and places each photo on the path', () => {
  const TwoLines = template('anniversary-two-lines');
  render(
    <TwoLines
      data={{
        ...REAL_DETAILS,
        togetherSince: '2021-02-14',
        galleryImages: [{ url: 'one.jpg', alt: 'First photo' }, { url: 'two.jpg', alt: 'Second photo' }],
      }}
      showCreateCta={false}
    />
  );
  expect(screen.getByText('The day our lines crossed')).toBeInTheDocument();
  expect(screen.getByText(/2021/, { selector: 'time' })).toHaveAttribute('dateTime', '2021-02-14');
  expect(screen.getByRole('img', { name: 'First photo' })).toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'Second photo' })).toBeInTheDocument();
  expect(screen.getByText('Side by side')).toBeInTheDocument();
});

test('an anniversary opens like a sealed letter with a heart seal', () => {
  const { container } = render(
    <BirthdayReveal occasion="anniversary" recipientName="Ama"><p>Experience</p></BirthdayReveal>
  );
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Happy Anniversary');
  expect(screen.getByText('An Anniversary Surprise')).toBeInTheDocument();
  expect(screen.getByText('For Ama')).toBeInTheDocument();
  expect(container.querySelector('.reveal-envelope-card-title')).toHaveTextContent('Happy Anniversary');
  expect(container.querySelector('.reveal-envelope-seal')).toHaveTextContent('♥');
});

test('Christmas keeps its own card title and snowflake seal', () => {
  const { container } = render(<BirthdayReveal occasion="christmas"><p>Experience</p></BirthdayReveal>);
  expect(container.querySelector('.reveal-envelope-card-title')).toHaveTextContent('Merry Christmas');
  expect(container.querySelector('.reveal-envelope-seal')).toHaveTextContent('❄');
});

test('the builder previews anniversary templates with anniversary photos, not birthday ones', () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TemplateProductPreview
        template={template('anniversary-two-lines')}
        className="experience-color-purple"
        occasion="anniversary"
        musicEnabled={false}
      />
    </QueryClientProvider>,
  );
  expect(screen.getByAltText(/two coffee cups on a café table/)).toBeInTheDocument();
  expect(screen.queryByAltText(/birthday cake/i)).not.toBeInTheDocument();
});

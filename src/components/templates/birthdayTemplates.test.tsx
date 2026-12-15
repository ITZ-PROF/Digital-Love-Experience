import { render, screen } from '@testing-library/react';
import { BIRTHDAY_TEMPLATES, getBirthdayTemplate } from './birthdayTemplates';
import { BIRTHDAY_TEMPLATE_KEYS, isBirthdayTemplateKey } from './birthdayTemplateKeys';

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}));

test('every template key has exactly one registered template', () => {
  expect(BIRTHDAY_TEMPLATES.map((template) => template.id)).toEqual([...BIRTHDAY_TEMPLATE_KEYS]);
  expect(getBirthdayTemplate('birthday-romantic')?.name).toBe('Romantic');
  expect(getBirthdayTemplate('unknown-template')).toBeUndefined();
  expect(isBirthdayTemplateKey('birthday-memory-book')).toBe(true);
  expect(isBirthdayTemplateKey('')).toBe(false);
});

test.each(BIRTHDAY_TEMPLATES.map((template) => [template.name, template] as const))(
  '%s renders the recipient, message, sign-off and the extra section',
  (_name, { component: Template }) => {
    render(
      <Template
        data={{
          recipientName: 'Ama',
          senderName: 'Kojo',
          title: 'Happy Birthday, Ama!',
          heroImageUrl: 'https://storage.example.test/ama.jpg',
          heroImageAlt: 'Photo for Ama',
          letterParagraphs: ['You make every day brighter.'],
          letterSignoff: 'Always yours,',
          quoteText: 'Count your life by smiles.',
        }}
        showCreateCta={false}
        afterQuote={<p>Reply section</p>}
      />
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Happy Birthday,\s*Ama!/);
    expect(screen.getByAltText('Photo for Ama')).toHaveAttribute('src', 'https://storage.example.test/ama.jpg');
    expect(screen.getByText('Count your life by smiles.', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Reply section')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create Experience' })).not.toBeInTheDocument();
  },
);

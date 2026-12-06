import { toBirthdayTemplateData } from './experienceTemplateData';

const baseExperience = {
    recipientName: 'Eleanor',
    creatorName: 'Thomas',
    occasion: 'birthday',
    heartfeltMessage: 'Happy birthday!',
    quoteText: null,
    createdAt: '2026-11-20T10:00:00.000Z',
};

test('shows the milestone above the title when one is given', () => {
    const data = toBirthdayTemplateData({ ...baseExperience, milestone: ' Thirty years ' });
    expect(data.occasionLabel).toBe('CELEBRATING THIRTY YEARS');
});

test('falls back to a fixed birthday line without a milestone', () => {
    expect(toBirthdayTemplateData(baseExperience).occasionLabel).toBe('A BIRTHDAY CELEBRATION');
    expect(toBirthdayTemplateData({ ...baseExperience, milestone: '   ' }).occasionLabel).toBe('A BIRTHDAY CELEBRATION');
});

test('dates the letter on the day the recipient first opened it', () => {
    const opened = toBirthdayTemplateData({ ...baseExperience, firstOpenedAt: '2026-12-02T09:30:00.000Z' });
    expect(opened.letterDateIso).toBe('2026-12-02');
});

test('shows today until the recipient has opened the link', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-05T12:00:00.000Z'));
    try {
        expect(toBirthdayTemplateData({ ...baseExperience, firstOpenedAt: null }).letterDateIso).toBe('2026-12-05');
    } finally {
        jest.useRealTimers();
    }
});

test('fills the recipient name into the greeting and keeps the defaults when empty', () => {
    const custom = toBirthdayTemplateData({ ...baseExperience, letterGreeting: 'My dearest {name},', letterSignoff: 'Forever yours,' });
    expect(custom.letterGreeting).toBe('My dearest Eleanor,');
    expect(custom.letterSignoff).toBe('Forever yours,');

    const defaults = toBirthdayTemplateData({ ...baseExperience, letterGreeting: null, letterSignoff: '  ' });
    expect(defaults.letterGreeting).toBe('Dear Eleanor,');
    expect(defaults.letterSignoff).toBe('With love,');
});

test('uses occasion-neutral alt text for an uploaded photo', () => {
    const data = toBirthdayTemplateData({ ...baseExperience, heroImageUrl: 'https://example.com/photo.jpg' });
    expect(data.heroImageAlt).toBe('Photo for Eleanor');
});

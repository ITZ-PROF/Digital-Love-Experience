import { act, fireEvent, render, screen } from '@testing-library/react';
import BirthdayReveal, { UNWRAP_DURATION_MS } from './BirthdayReveal';

beforeEach(() => {
    jest.useFakeTimers();
    window.scrollTo = jest.fn();
});

afterEach(() => {
    jest.useRealTimers();
});

test('keeps the experience hidden until the present is opened, then removes the reveal', () => {
    render(
        <BirthdayReveal className="experience-color-crimson">
            <h2>Happy Birthday, Sam!</h2>
        </BirthdayReveal>
    );

    expect(screen.getByRole('heading', { name: /make a\s*wish/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Happy Birthday, Sam!' })).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Open Your Present' }));
    expect(screen.getByRole('button', { name: 'Open Your Present' })).toBeDisabled();

    act(() => {
        jest.advanceTimersByTime(UNWRAP_DURATION_MS);
    });

    expect(screen.queryByRole('heading', { name: /make a\s*wish/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Happy Birthday, Sam!' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
});

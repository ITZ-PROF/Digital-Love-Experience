import { fireEvent, render, screen } from '@testing-library/react';
import RecipientReply from './RecipientReply';

const mockSendReply = jest.fn();

jest.mock('../../../hooks/use-experiences', () => ({
    useSendExperienceReply: () => ({ mutate: mockSendReply, isPending: false, error: null }),
}));

beforeEach(() => {
    mockSendReply.mockReset();
});

test('sends a heart with the trimmed thank-you note', () => {
    render(<RecipientReply token="share-token" senderName="Thomas" reply={null} />);

    expect(screen.getByRole('heading', { name: 'Send Thomas some love' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Thank-you note (optional)'), { target: { value: '  Thank you!  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send love ♥' }));

    expect(mockSendReply).toHaveBeenCalledWith('Thank you!', expect.any(Object));
});

test('a heart can be sent without a note', () => {
    render(<RecipientReply token="share-token" senderName="Thomas" reply={null} />);

    fireEvent.click(screen.getByRole('button', { name: 'Send love ♥' }));

    expect(mockSendReply).toHaveBeenCalledWith('', expect.any(Object));
});

test('shows a sent reply and lets the recipient edit it', () => {
    render(
        <RecipientReply
            token="share-token"
            senderName="Thomas"
            reply={{ message: 'You made my day', repliedAt: '2026-12-04T10:00:00.000Z' }}
        />
    );

    expect(screen.getByRole('heading', { name: 'Love sent to Thomas' })).toBeInTheDocument();
    expect(screen.getByText('“You made my day”')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit my note' }));
    expect(screen.getByLabelText('Thank-you note (optional)')).toHaveValue('You made my day');
    expect(screen.getByRole('button', { name: 'Update my reply ♥' })).toBeInTheDocument();
});

test('in preview mode it shows the sent state without sending anything', () => {
    render(<RecipientReply token="" senderName="Thomas" reply={null} demo />);

    fireEvent.change(screen.getByLabelText('Thank-you note (optional)'), { target: { value: 'Lovely!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send love ♥' }));

    expect(mockSendReply).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Love sent to Thomas' })).toBeInTheDocument();
    expect(screen.getByText('“Lovely!”')).toBeInTheDocument();
});

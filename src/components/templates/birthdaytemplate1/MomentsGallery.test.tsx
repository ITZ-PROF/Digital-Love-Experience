import { fireEvent, render, screen, within } from '@testing-library/react';
import MomentsGallery from './MomentsGallery';

const images = [1, 2, 3].map((n) => ({ url: `https://example.com/${n}.jpg`, alt: `Memory ${n} with Eleanor` }));

test('renders nothing when there are no photos', () => {
    const { container } = render(<MomentsGallery images={[]} />);
    expect(container).toBeEmptyDOMElement();
});

test('shows the collage and opens a photo full-screen with previous/next', () => {
    render(<MomentsGallery images={images} />);

    expect(screen.getByRole('heading', { name: 'Our moments' })).toBeInTheDocument();
    const grid = screen.getByRole('list');
    expect(grid).toHaveClass('moments-count-3');
    expect(within(grid).getAllByRole('img')).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'Open photo 2 of 3' }));
    expect(screen.getByText('2 / 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByText('3 / 3')).toBeInTheDocument();

    // Wraps around from the last photo to the first.
    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByText('1 / 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
    expect(screen.getByText('3 / 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close photo viewer' }));
    expect(screen.queryByText('3 / 3')).not.toBeInTheDocument();
});

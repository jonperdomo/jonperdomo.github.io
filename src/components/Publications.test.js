import { render, screen } from '@testing-library/react';
import Publications from './Publications';
import { publications } from '../data/publications';

test('shows a DOI link for each publication', () => {
  render(<Publications />);

  publications.forEach(publication => {
    expect(
      screen.getByRole('link', { name: `DOI: ${publication.doi}` })
    ).toHaveAttribute('href', `https://doi.org/${publication.doi}`);
  });
});

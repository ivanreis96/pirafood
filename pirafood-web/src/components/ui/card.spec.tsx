import { render, screen } from '@testing-library/react';
import { Card } from './card';

describe('Card', () => {
  it('groups related content without changing its accessible text', () => {
    render(<Card>Estado da integracao</Card>);

    expect(screen.getByText('Estado da integracao')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { Button } from './button';

describe('Button', () => {
  it('renders a semantic button with its accessible name', () => {
    render(<Button>Atualizar</Button>);

    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeEnabled();
  });
});

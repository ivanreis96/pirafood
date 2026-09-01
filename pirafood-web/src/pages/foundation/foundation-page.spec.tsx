import { render, screen } from '@testing-library/react';
import { FoundationPage } from './foundation-page';

jest.mock('../../features/integration/integration-query', () => ({
  useIntegrationStatus: () => ({
    isPending: false,
    isError: true,
    refetch: jest.fn(),
  }),
}));

describe('FoundationPage', () => {
  it('provides a semantic page heading and an accessible retry control', () => {
    render(<FoundationPage />);

    expect(screen.getByRole('heading', { name: 'PiraFood' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
  });
});

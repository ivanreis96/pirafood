import { render, screen } from '@testing-library/react';
import { IntegrationStatusCard } from './integration-status-card';

describe('IntegrationStatusCard', () => {
  it.each([
    ['healthy', 'Integracao saudavel'],
    ['database_unavailable', 'Persistencia indisponivel'],
    ['api_unreachable', 'API inacessivel'],
  ] as const)('describes the %s state with text', (state, expectedText) => {
    render(<IntegrationStatusCard state={state} onRetry={jest.fn()} />);

    expect(screen.getByText(expectedText)).toBeInTheDocument();
  });

  it('provides an accessible retry action after a failure', () => {
    render(<IntegrationStatusCard state="api_unreachable" onRetry={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
  });
});

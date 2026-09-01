import { useIntegrationStatus } from '../../features/integration/integration-query';
import { IntegrationStatusCard } from '../../features/integration/integration-status-card';
import type { ReactElement } from 'react';

export function FoundationPage(): ReactElement {
  const integration = useIntegrationStatus();
  const state = integration.isPending
    ? 'loading'
    : integration.isError
      ? 'api_unreachable'
      : integration.data.status;

  return (
    <main className="foundation-page">
      <h1>PiraFood</h1>
      <p>Fundacao tecnica para experiencias locais de alimentacao.</p>
      <IntegrationStatusCard state={state} onRetry={() => void integration.refetch()} />
    </main>
  );
}

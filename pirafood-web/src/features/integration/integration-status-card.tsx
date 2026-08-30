import { CheckCircle2, RefreshCw, ServerCrash, TriangleAlert } from 'lucide-react';
import type { IntegrationStatusValue } from '@pirafood/contracts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { ReactElement } from 'react';

export type IntegrationCardState = IntegrationStatusValue | 'api_unreachable' | 'loading';

interface IntegrationStatusCardProps {
  state: IntegrationCardState;
  onRetry: () => void;
}

const contentByState = {
  loading: {
    title: 'Verificando integracao',
    description: 'Consultando a API e a persistencia configurada.',
    icon: RefreshCw,
  },
  healthy: {
    title: 'Integracao saudavel',
    description: 'A aplicacao web, a API e a persistencia estao conectadas.',
    icon: CheckCircle2,
  },
  database_unavailable: {
    title: 'Persistencia indisponivel',
    description: 'A API respondeu, mas nao conseguiu acessar a persistencia.',
    icon: TriangleAlert,
  },
  api_unreachable: {
    title: 'API inacessivel',
    description: 'A aplicacao web nao conseguiu se comunicar com a API.',
    icon: ServerCrash,
  },
} as const;

export function IntegrationStatusCard({
  state,
  onRetry,
}: IntegrationStatusCardProps): ReactElement {
  const content = contentByState[state];
  const Icon = content.icon;
  const retryAllowed = state === 'database_unavailable' || state === 'api_unreachable';

  return (
    <Card className="integration-status" aria-live="polite" aria-label="Estado da integracao">
      <Icon aria-hidden="true" className={state === 'healthy' ? 'status-success' : 'status-icon'} />
      <div>
        <h2>{content.title}</h2>
        <p>{content.description}</p>
      </div>
      {retryAllowed ? <Button onClick={onRetry}>Tentar novamente</Button> : null}
    </Card>
  );
}

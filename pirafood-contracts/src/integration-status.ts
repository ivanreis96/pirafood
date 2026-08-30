export const integrationStatuses = ['healthy', 'database_unavailable'] as const;

export type IntegrationStatusValue = (typeof integrationStatuses)[number];

export interface IntegrationStatus {
  status: IntegrationStatusValue;
  checkedAt: string;
  checks: {
    database: 'connected' | 'unavailable';
  };
}

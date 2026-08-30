import { integrationStatuses, type IntegrationStatus } from './integration-status';

describe('integration status contract', () => {
  it('exposes only the supported availability states', () => {
    expect(integrationStatuses).toEqual(['healthy', 'database_unavailable']);
  });

  it('accepts the documented response shape', () => {
    const status: IntegrationStatus = {
      status: 'healthy',
      checkedAt: '2026-08-30T12:00:00.000Z',
      checks: { database: 'connected' },
    };

    expect(status.checks.database).toBe('connected');
  });
});

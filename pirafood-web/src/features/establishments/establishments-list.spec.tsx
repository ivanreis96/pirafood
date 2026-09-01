import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import * as useEstablishmentsModule from './use-establishments';
import { EstablishmentsList } from './establishments-list';

describe('EstablishmentsList', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders all establishments from query data', () => {
    jest.spyOn(useEstablishmentsModule, 'useEstablishments').mockReturnValue({
      data: [
        { id: 'est-1', name: 'Padaria Aurora', createdAt: '2026-09-01T00:00:00.000Z' },
        { id: 'est-2', name: 'Cantina Centro', createdAt: '2026-09-01T00:00:00.000Z' },
      ],
      isPending: false,
      isError: false,
    } as never);

    render(
      <MemoryRouter>
        <EstablishmentsList />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /Padaria Aurora/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Cantina Centro/i })).toBeInTheDocument();
  });

  it('renders a clear empty state when the user has no establishments', () => {
    jest.spyOn(useEstablishmentsModule, 'useEstablishments').mockReturnValue({
      data: [],
      isPending: false,
      isError: false,
    } as never);

    render(
      <MemoryRouter>
        <EstablishmentsList />
      </MemoryRouter>,
    );

    expect(
      screen.getByText('Voce ainda nao possui estabelecimentos. Crie o primeiro para comecar.'),
    ).toBeInTheDocument();
  });

  it('supports keyboard navigation and activation for establishment links', async () => {
    jest.spyOn(useEstablishmentsModule, 'useEstablishments').mockReturnValue({
      data: [
        { id: 'est-1', name: 'Padaria Aurora', createdAt: '2026-09-01T00:00:00.000Z' },
        { id: 'est-2', name: 'Cantina Centro', createdAt: '2026-09-01T00:00:00.000Z' },
      ],
      isPending: false,
      isError: false,
    } as never);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route path="/account" element={<EstablishmentsList />} />
          <Route path="/establishments/:id" element={<p>Detalhe do estabelecimento</p>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.tab();
    expect(screen.getByRole('link', { name: /Padaria Aurora/i })).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(screen.getByText('Detalhe do estabelecimento')).toBeInTheDocument());
  });
});

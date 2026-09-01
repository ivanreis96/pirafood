import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../../features/auth/protected-route';
import * as authModule from '../../features/auth/use-auth';
import * as establishmentsModule from '../../features/establishments/use-establishments';
import { EstablishmentPage } from './establishment-page';

function renderProtectedRoute(
  initialPath = '/establishments/550e8400-e29b-41d4-a716-446655440000',
) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/account" element={<p>Minha conta</p>} />
        <Route
          path="/establishments/:id"
          element={
            <ProtectedRoute>
              <EstablishmentPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('EstablishmentPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders establishment basic admin data when authorized', async () => {
    jest.spyOn(authModule, 'useCurrentUser').mockReturnValue({
      data: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
      isPending: false,
    } as never);
    jest.spyOn(establishmentsModule, 'useEstablishment').mockReturnValue({
      data: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Padaria Aurora',
        createdAt: '2026-09-01T00:00:00.000Z',
      },
      isPending: false,
      isError: false,
    } as never);

    renderProtectedRoute();

    await waitFor(() => expect(screen.getByText('Padaria Aurora')).toBeInTheDocument());
    expect(screen.getByText(/Criado em:/i)).toBeInTheDocument();
  });

  it('shows not found message when API resolves detail as null', async () => {
    jest.spyOn(authModule, 'useCurrentUser').mockReturnValue({
      data: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
      isPending: false,
    } as never);
    jest.spyOn(establishmentsModule, 'useEstablishment').mockReturnValue({
      data: null,
      isPending: false,
      isError: false,
    } as never);

    renderProtectedRoute();

    await waitFor(() =>
      expect(screen.getByText('Estabelecimento nao encontrado')).toBeInTheDocument(),
    );
  });

  it('blocks unauthenticated access to /establishments/:id through ProtectedRoute', async () => {
    jest
      .spyOn(authModule, 'useCurrentUser')
      .mockReturnValue({ data: null, isPending: false } as never);

    renderProtectedRoute();

    await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument());
    expect(screen.queryByText('Padaria Aurora')).not.toBeInTheDocument();
  });

  it('supports keyboard operation in detail flow via back navigation link', async () => {
    jest.spyOn(authModule, 'useCurrentUser').mockReturnValue({
      data: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
      isPending: false,
    } as never);
    jest.spyOn(establishmentsModule, 'useEstablishment').mockReturnValue({
      data: {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Padaria Aurora',
        createdAt: '2026-09-01T00:00:00.000Z',
      },
      isPending: false,
      isError: false,
    } as never);
    const user = userEvent.setup();

    renderProtectedRoute();

    await waitFor(() => expect(screen.getByText('Padaria Aurora')).toBeInTheDocument());

    await user.tab();
    expect(screen.getByRole('link', { name: 'Voltar para minha conta' })).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(screen.getByText('Minha conta')).toBeInTheDocument());
  });
});

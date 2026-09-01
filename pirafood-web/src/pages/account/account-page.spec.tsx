import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { PropsWithChildren } from 'react';
import { AccountPage } from './account-page';
import { AUTH_ME_QUERY_KEY } from '../../features/auth/use-auth';

jest.mock('../../features/establishments/establishment-create-form', () => ({
  EstablishmentCreateForm: () => <div>EstablishmentCreateForm</div>,
}));

jest.mock('../../features/establishments/establishments-list', () => ({
  EstablishmentsList: () => <div>EstablishmentsList</div>,
}));

function response(body: unknown, status: number): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function renderWithUser(user: { id: string; name: string; email: string }) {
  const client = new QueryClient();
  client.setQueryData(AUTH_ME_QUERY_KEY, user);
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );

  return render(<AccountPage />, { wrapper });
}

describe('AccountPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it("renders the authenticated user's name and email from useCurrentUser()", () => {
    renderWithUser({ id: 'user-1', name: 'Ana', email: 'ana@example.com' });

    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('ana@example.com')).toBeInTheDocument();
  });

  it('logout action invokes the mutation and navigates to /login', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response(undefined, 204));
    const client = new QueryClient();
    client.setQueryData(AUTH_ME_QUERY_KEY, { id: 'user-1', name: 'Ana', email: 'ana@example.com' });
    const user = userEvent.setup();

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/account']}>
          <Routes>
            <Route path="/account" element={<AccountPage />} />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument());
    expect(client.getQueryData(AUTH_ME_QUERY_KEY)).toBeNull();
  });
});

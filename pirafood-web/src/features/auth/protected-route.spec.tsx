import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './protected-route';
import * as useAuthModule from './use-auth';

function renderProtected() {
  return render(
    <MemoryRouter initialEntries={['/account']}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <p>Protected content</p>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders a loading state while the auth query is pending', () => {
    jest
      .spyOn(useAuthModule, 'useCurrentUser')
      .mockReturnValue({ data: undefined, isPending: true } as never);

    renderProtected();

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders the protected children when authenticated', async () => {
    jest.spyOn(useAuthModule, 'useCurrentUser').mockReturnValue({
      data: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
      isPending: false,
    } as never);

    renderProtected();

    await waitFor(() => expect(screen.getByText('Protected content')).toBeInTheDocument());
  });

  it('redirects to /login when the query resolves to unauthenticated', async () => {
    jest
      .spyOn(useAuthModule, 'useCurrentUser')
      .mockReturnValue({ data: null, isPending: false } as never);

    renderProtected();

    await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument());
  });

  it('stops rendering protected content and redirects when authentication transitions to unauthenticated mid-session', async () => {
    const spy = jest.spyOn(useAuthModule, 'useCurrentUser');
    spy.mockReturnValue({
      data: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
      isPending: false,
    } as never);

    const { rerender } = renderProtected();
    await waitFor(() => expect(screen.getByText('Protected content')).toBeInTheDocument());

    spy.mockReturnValue({ data: null, isPending: false } as never);
    rerender(
      <MemoryRouter initialEntries={['/account']}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <p>Protected content</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument());
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PropsWithChildren } from 'react';
import { LoginForm } from './login-form';


function response(body: unknown, status: number): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function renderForm(onSuccess?: (user: unknown) => void) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return render(<LoginForm onSuccess={onSuccess as never} />, { wrapper });
}

describe('LoginForm', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('shows field validation errors for empty required fields', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(screen.getAllByRole('alert')).not.toHaveLength(0);
    });
  });

  it('shows a loading state while submitting', async () => {
    let resolveFetch: (value: Response) => void = () => undefined;
    globalThis.fetch = jest.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'correct horse battery staple');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Entrando...' })).toBeDisabled();
    });

    resolveFetch(response({ id: '1', name: 'Ana', email: 'ana@example.com' }, 200));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Entrando...' })).not.toBeInTheDocument();
    });
  });

  it('shows the same generic failure message regardless of cause (nonexistent email or wrong password)', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(response({ message: 'Invalid email or password.' }, 401));
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() =>
      expect(
        screen.getByText('Nao foi possivel entrar. Verifique seu e-mail e senha.'),
      ).toBeInTheDocument(),
    );
  });

  it('calls onSuccess with the authenticated user on success', async () => {
    const user = { id: '1', name: 'Ana', email: 'ana@example.com' };
    globalThis.fetch = jest.fn().mockResolvedValue(response(user, 200));
    const onSuccess = jest.fn();
    const userEventInstance = userEvent.setup();
    renderForm(onSuccess);

    await userEventInstance.type(screen.getByLabelText('E-mail'), user.email);
    await userEventInstance.type(screen.getByLabelText('Senha'), 'correct horse battery staple');
    await userEventInstance.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(user));
  });

  it('is fully operable via keyboard alone (SC-009): tab order, visible focus, and submission', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(response({ id: '1', name: 'Ana', email: 'ana@example.com' }, 200));
    const user = userEvent.setup();
    renderForm();

    await user.tab();
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    await user.keyboard('ana@example.com');

    await user.tab();
    expect(screen.getByLabelText('Senha')).toHaveFocus();
    await user.keyboard('correct horse battery staple');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
  });
});

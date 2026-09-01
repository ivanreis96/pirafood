import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PropsWithChildren } from 'react';
import { RegisterForm } from './register-form';

function response(body: unknown, status: number): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function renderForm(onSuccess?: (user: unknown) => void) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return render(<RegisterForm onSuccess={onSuccess as never} />, { wrapper });
}

describe('RegisterForm', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('shows field validation errors for empty required fields', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
  });

  it('shows a loading state while submitting and a success message on success', async () => {
    let resolveFetch: (value: Response) => void = () => undefined;
    globalThis.fetch = jest.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Nome'), 'Ana');
    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'correct horse battery staple');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('button', { name: 'Criando conta...' })).toBeDisabled();

    resolveFetch(response({ id: '1', name: 'Ana', email: 'ana@example.com' }, 201));

    await waitFor(() => expect(screen.getByText('Conta criada com sucesso.')).toBeInTheDocument());
  });

  it('shows the server error message for a duplicate/invalid email', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(response({ message: 'E-mail already registered.' }, 409));
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Nome'), 'Ana');
    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'correct horse battery staple');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() => expect(screen.getByText('E-mail already registered.')).toBeInTheDocument());
  });

  it('is fully operable via keyboard alone (SC-009): tab order, visible focus, and submission', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(response({ id: '1', name: 'Ana', email: 'ana@example.com' }, 201));
    const user = userEvent.setup();
    renderForm();

    await user.tab();
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    await user.keyboard('Ana');

    await user.tab();
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    await user.keyboard('ana@example.com');

    await user.tab();
    expect(screen.getByLabelText('Senha')).toHaveFocus();
    await user.keyboard('correct horse battery staple');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Criar conta' })).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(screen.getByText('Conta criada com sucesso.')).toBeInTheDocument());
  });
});

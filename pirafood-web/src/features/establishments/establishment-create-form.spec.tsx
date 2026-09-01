import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PropsWithChildren } from 'react';
import { EstablishmentCreateForm } from './establishment-create-form';

function response(body: unknown, status: number): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function renderForm() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return render(<EstablishmentCreateForm />, { wrapper });
}

describe('EstablishmentCreateForm', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete (globalThis as Partial<typeof globalThis>).fetch;
  });

  it('shows field validation errors for empty name', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.click(screen.getByRole('button', { name: 'Criar estabelecimento' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('shows a loading state while submitting and success on completion', async () => {
    let resolveFetch: (value: Response) => void = () => undefined;
    globalThis.fetch = jest.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByLabelText('Nome do estabelecimento'), 'Padaria Aurora');
    await user.click(screen.getByRole('button', { name: 'Criar estabelecimento' }));

    expect(
      await screen.findByRole('button', { name: 'Criando estabelecimento...' }),
    ).toBeDisabled();

    resolveFetch(
      response({ id: 'est-1', name: 'Padaria Aurora', createdAt: '2026-09-01T00:00:00.000Z' }, 201),
    );

    await waitFor(() =>
      expect(screen.getByText('Estabelecimento criado com sucesso.')).toBeInTheDocument(),
    );
  });

  it('shows API error message when creation fails', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response({ message: 'Nome invalido.' }, 400));
    const user = userEvent.setup();
    renderForm();

    await user.type(
      screen.getByLabelText('Nome do estabelecimento'),
      'Padaria com erro de backend',
    );
    await user.click(screen.getByRole('button', { name: 'Criar estabelecimento' }));

    await waitFor(() => expect(screen.getByText('Nome invalido.')).toBeInTheDocument());
  });

  it('is operable with keyboard only: tab order and submit via Enter', async () => {
    globalThis.fetch = jest
      .fn()
      .mockResolvedValue(
        response(
          { id: 'est-1', name: 'Padaria Aurora', createdAt: '2026-09-01T00:00:00.000Z' },
          201,
        ),
      );
    const user = userEvent.setup();
    renderForm();

    await user.tab();
    expect(screen.getByLabelText('Nome do estabelecimento')).toHaveFocus();
    await user.keyboard('Padaria Aurora');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Criar estabelecimento' })).toHaveFocus();
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(screen.getByText('Estabelecimento criado com sucesso.')).toBeInTheDocument(),
    );
  });
});

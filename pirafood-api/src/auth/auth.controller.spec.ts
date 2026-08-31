import type { Response } from 'express';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import type { AuthenticatedUser } from '@pirafood/contracts';

function mockResponse(): jest.Mocked<Pick<Response, 'cookie' | 'clearCookie'>> {
  return { cookie: jest.fn(), clearCookie: jest.fn() } as never;
}

const user: AuthenticatedUser = { id: 'user-1', name: 'Ana', email: 'ana@example.com' };

describe('AuthController', () => {
  it('register delegates to AuthService.register and returns its result', async () => {
    const authService = { register: jest.fn().mockResolvedValue(user) } as unknown as AuthService;
    const controller = new AuthController(authService);
    const dto = { name: 'Ana', email: 'ana@example.com', password: 'correct horse battery staple' };

    await expect(controller.register(dto)).resolves.toEqual(user);
    expect(authService.register).toHaveBeenCalledWith(dto);
  });

  it('login delegates to AuthService.login and sets the pirafood_session cookie with the documented attributes', async () => {
    const authService = {
      login: jest.fn().mockResolvedValue({ user, token: 'signed-jwt' }),
    } as unknown as AuthService;
    const controller = new AuthController(authService);
    const response = mockResponse();

    const result = await controller.login({ email: user.email, password: 'x' }, response as never);

    expect(result).toEqual(user);
    expect(response.cookie).toHaveBeenCalledWith(
      'pirafood_session',
      'signed-jwt',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      }),
    );
  });

  it('GET /auth/me returns only the AuthenticatedUser shape for the authenticated user', async () => {
    const authService = {
      reissueToken: jest.fn().mockResolvedValue('refreshed-jwt'),
    } as unknown as AuthService;
    const controller = new AuthController(authService);
    const response = mockResponse();
    const request = { user } as never;

    const result = await controller.me(request, response as never);

    expect(result).toEqual(user);
    expect(result).not.toHaveProperty('password');
    expect(result).not.toHaveProperty('passwordHash');
    expect(response.cookie).toHaveBeenCalledWith(
      'pirafood_session',
      'refreshed-jwt',
      expect.objectContaining({ httpOnly: true }),
    );
  });

  it('logout clears the pirafood_session cookie', () => {
    const authService = {} as AuthService;
    const controller = new AuthController(authService);
    const response = mockResponse();

    controller.logout(response as never);

    expect(response.clearCookie).toHaveBeenCalledWith(
      'pirafood_session',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
  });
});

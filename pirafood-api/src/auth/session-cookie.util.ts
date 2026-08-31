import type { Response } from 'express';
import { loadEnvironment } from '../config/environment';
import { SESSION_COOKIE_NAME } from './jwt-cookie.strategy';

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/** Issues/refreshes the pirafood_session cookie (sliding expiration). */
export function setSessionCookie(response: Response, token: string): void {
  const { sessionTtlSeconds } = loadEnvironment();

  response.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
    maxAge: sessionTtlSeconds * 1000,
  });
}

/** Clears the session cookie on logout; deliberately does not reissue a token. */
export function clearSessionCookie(response: Response): void {
  response.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction(),
    path: '/',
  });
}

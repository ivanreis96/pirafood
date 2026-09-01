import { AuthGuard } from '@nestjs/passport';

/** Applies the `jwt` (cookie-based) strategy to protected routes. */
export class JwtAuthGuard extends AuthGuard('jwt') {}

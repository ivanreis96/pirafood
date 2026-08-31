export interface ApiEnvironment {
  databaseUrl: string;
  port: number;
  jwtSecret: string;
  sessionTtlSeconds: number;
}

const WEAK_JWT_SECRETS = new Set([
  'changeme',
  'secret',
  'password',
  'replace-with-openssl-rand-hex-32-output-min-32-chars',
]);

const MIN_JWT_SECRET_LENGTH = 32;

function validateJwtSecret(jwtSecret: string | undefined): string {
  if (!jwtSecret) {
    throw new Error('AUTH_JWT_SECRET must be configured.');
  }

  if (jwtSecret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`AUTH_JWT_SECRET must have at least ${MIN_JWT_SECRET_LENGTH} characters.`);
  }

  if (WEAK_JWT_SECRETS.has(jwtSecret.toLowerCase())) {
    throw new Error('AUTH_JWT_SECRET must not be a known weak/placeholder value.');
  }

  return jwtSecret;
}

function validateSessionTtlSeconds(value: string | undefined): number {
  const sessionTtlSeconds = Number(value ?? 604800);

  if (!Number.isInteger(sessionTtlSeconds) || sessionTtlSeconds < 1) {
    throw new Error('AUTH_SESSION_TTL_SECONDS must be a positive integer.');
  }

  return sessionTtlSeconds;
}

export function loadEnvironment(environment: NodeJS.ProcessEnv = process.env): ApiEnvironment {
  const databaseUrl = environment.DATABASE_URL;
  const port = Number(environment.API_PORT ?? 3000);

  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be configured.');
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('API_PORT must be a valid port number.');
  }

  const jwtSecret = validateJwtSecret(environment.AUTH_JWT_SECRET);
  const sessionTtlSeconds = validateSessionTtlSeconds(environment.AUTH_SESSION_TTL_SECONDS);

  return { databaseUrl, port, jwtSecret, sessionTtlSeconds };
}

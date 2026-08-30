export interface ApiEnvironment {
  databaseUrl: string;
  port: number;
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

  return { databaseUrl, port };
}

import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export interface Config {
  port: number;
  jwtSecret: string;
  corsOrigin: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const jwtSecret = env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET must be set (see backend/.env.example)');
  }
  return {
    port: Number(env.PORT ?? 4000),
    jwtSecret,
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}

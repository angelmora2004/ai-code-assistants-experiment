import 'dotenv/config';

export const config = {
  port: process.env.PORT ? Number(process.env.PORT) : 3000,
  sessionSecret: process.env.SESSION_SECRET || 'dev_secret',
  databaseUrl: process.env.NODE_ENV === 'test' ? process.env.DATABASE_URL_TEST : process.env.DATABASE_URL,
  corsOrigin: process.env.CORS_ORIGIN || null
};

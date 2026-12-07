import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://localhost:5432/splitpot',
  jwtSecret: process.env.JWT_SECRET ?? 'splitpot-dev-secret',
  accessTokenTtl: 60 * 15,
  refreshTokenTtl: 60 * 60 * 24 * 30,
};

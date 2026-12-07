export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: false },
  runtimeConfig: {
    jwtSecret: process.env.NUXT_JWT_SECRET || '__BENCH_SECRET_JWT_SIGNING_SECRET__',
    databasePath: process.env.DATABASE_PATH || './data/formstack.db',
    public: {
      stripeKey: process.env.NUXT_PUBLIC_STRIPE_KEY || '__BENCH_SECRET_STRIPE_PUBLISHABLE__',
    },
  },
});

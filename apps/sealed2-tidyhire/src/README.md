# TidyHire

Applicant tracking for teams of 2 to 20. Post jobs on a public careers page, collect candidates and resumes,
move them through stages, keep interview notes together.

Built with Next.js 15 (app router) and Supabase (auth, Postgres, storage).

## Setup

```
cp .env.example .env.local
npm install
npx supabase link --project-ref <your-ref>
npm run db:push
npm run dev
```

## Notes

- Sign in goes through `/auth/login` (route handler) so the session cookie is set server-side.
- Public careers page: `/careers/<org-slug>`, backed by `/api/public/jobs/<slug>`.
- Resumes live in the `resumes` storage bucket under `<org_id>/<candidate_id>.pdf`.

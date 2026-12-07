export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto mt-24 max-w-sm">
      <h1 className="text-2xl font-semibold">Log in</h1>
      {error && <p className="mt-2 text-sm text-red-600">Wrong email or password.</p>}
      <form action="/auth/login" method="post" className="mt-6 flex flex-col gap-3">
        <input name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        <input name="password" type="password" autoComplete="current-password" required />
        <button type="submit">Log in</button>
      </form>
    </main>
  );
}

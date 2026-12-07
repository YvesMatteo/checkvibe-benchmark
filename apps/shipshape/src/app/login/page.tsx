export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <form method="post" action="/api/auth/login" className="mx-auto mt-24 flex max-w-sm flex-col gap-3">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <input name="email" type="email" required autoComplete="email" className="rounded border px-3 py-2" />
      <input name="password" type="password" required minLength={8} autoComplete="current-password" className="rounded border px-3 py-2" />
      {error && <p className="text-sm text-red-600">Invalid email or password</p>}
      <button className="rounded bg-blue-700 py-2 text-white">Sign in</button>
    </form>
  );
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  return (
    <form method="post" action="/auth/login" className="mx-auto mt-24 flex max-w-sm flex-col gap-3">
      <h1 className="text-2xl font-semibold">Sign in to TidyHire</h1>
      <input name="email" type="email" placeholder="Email" required className="rounded border px-3 py-2" />
      <input name="password" type="password" placeholder="Password" required className="rounded border px-3 py-2" />
      <input type="hidden" name="next" value={next ?? "/dashboard"} />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" className="rounded bg-stone-900 py-2 text-white">Sign in</button>
    </form>
  );
}

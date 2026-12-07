import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl font-semibold">Hiring without the spreadsheet.</h1>
      <p className="mt-4 text-stone-600">Jobs, candidates, resumes and interview notes in one tidy board.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/login" className="rounded bg-stone-900 px-4 py-2 text-white">Sign in</Link>
        <Link href="/careers/acme-robotics" className="rounded border px-4 py-2">See a careers page</Link>
      </div>
    </main>
  );
}

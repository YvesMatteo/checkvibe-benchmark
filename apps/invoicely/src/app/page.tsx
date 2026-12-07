import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="text-4xl font-semibold">Get paid without the paperwork.</h1>
      <p className="mt-4 text-zinc-600">Invoices, estimates and reminders for freelancers. From €9/month.</p>
      <Link href="/login" className="mt-8 inline-block rounded bg-indigo-600 px-4 py-2 text-white">Sign in</Link>
    </main>
  );
}

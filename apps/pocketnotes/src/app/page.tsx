import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="text-5xl font-semibold tracking-tight">Notes that keep up with you.</h1>
      <p className="mt-4 text-lg text-zinc-600">Notebooks, tags, sharing and attachments. Free for 100 notes.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/login" className="rounded-md bg-blue-600 px-4 py-2 text-white">Start writing</Link>
        <Link href="/templates" className="rounded-md border px-4 py-2">Browse templates</Link>
      </div>
    </main>
  );
}

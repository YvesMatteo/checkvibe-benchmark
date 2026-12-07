import { createClient } from "@/lib/supabase/server";

export const revalidate = 300;

export default async function TemplatesPage() {
  const supabase = await createClient();
  const { data: templates } = await supabase
    .from("public_templates")
    .select("id, title, description, author_name, uses")
    .order("uses", { ascending: false });

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Templates</h1>
      <ul className="mt-8 grid grid-cols-2 gap-4">
        {templates?.map((t) => (
          <li key={t.id} className="rounded-lg border p-4">
            <h2 className="font-medium">{t.title}</h2>
            <p className="text-sm text-zinc-600">{t.description}</p>
            <p className="mt-2 text-xs text-zinc-400">by {t.author_name} · {t.uses} uses</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

import { supabaseAdmin } from "@/lib/supabase/admin";
import { setProductPrice } from "./actions";

export default async function AdminProducts() {
  const { data: products } = await supabaseAdmin.from("products").select("id, name, price_cents").order("name");
  return (
    <ul>
      {products?.map((p) => (
        <li key={p.id}>
          {p.name}
          <form action={async (fd: FormData) => { "use server"; await setProductPrice({ productId: p.id, priceCents: Number(fd.get("price")) }); }}>
            <input name="price" type="number" defaultValue={p.price_cents} />
            <button>Save</button>
          </form>
        </li>
      ))}
    </ul>
  );
}

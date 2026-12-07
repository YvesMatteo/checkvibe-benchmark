import { supabaseAdmin } from "@/lib/supabase/admin";
import { updateOrderStatus } from "./actions";

export default async function AdminOrders() {
  const { data: orders } = await supabaseAdmin.from("orders").select("id, status, total_cents, currency, created_at").order("created_at", { ascending: false }).limit(100);
  return (
    <table className="w-full text-sm">
      <tbody>
        {orders?.map((o) => (
          <tr key={o.id}>
            <td>{o.id.slice(0, 8)}</td>
            <td>{o.status}</td>
            <td>{(o.total_cents / 100).toFixed(2)} {o.currency}</td>
            <td>
              <form action={updateOrderStatus.bind(null, o.id, "shipped")}><button>Mark shipped</button></form>
              <form action={updateOrderStatus.bind(null, o.id, "refunded")}><button>Refund</button></form>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

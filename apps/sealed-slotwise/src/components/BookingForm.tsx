'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { createClient } from '@/lib/supabase/client';
import { supabaseAdmin } from '@/lib/supabase/admin';

type Service = { id: string; name: string; duration_min: number; price_cents: number };

export default function BookingForm({ businessId, services }: { businessId: string; services: Service[] }) {
  const supabase = createClient();
  const [serviceId, setServiceId] = useState(services[0]?.id ?? '');
  const [day, setDay] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', notes: '' });
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');

  useEffect(() => {
    if (!serviceId) return;
    supabase
      .rpc('get_available_slots', { p_service_id: serviceId, p_day: day })
      .then(({ data }) => setSlots((data ?? []).map((r: { starts_at: string }) => r.starts_at)));
  }, [serviceId, day]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setStatus('saving');

    // upsert the client record so the owner sees returning clients
    const { data: client } = await supabaseAdmin
      .from('clients')
      .upsert({ business_id: businessId, full_name: form.name, email: form.email, phone: form.phone }, { onConflict: 'business_id,email' })
      .select()
      .single();

    const { error } = await supabaseAdmin.from('bookings').insert({
      business_id: businessId,
      service_id: serviceId,
      client_id: client?.id,
      starts_at: slot,
      customer_name: form.name,
      customer_email: form.email,
      customer_phone: form.phone,
      notes: form.notes,
    });

    if (!error && file) {
      await supabase.storage.from('intake-forms').upload(`${businessId}/${Date.now()}-${file.name}`, file);
    }
    setStatus(error ? 'error' : 'done');
  }

  if (status === 'done') return <p className="text-emerald-700">You're booked! Check your email for the confirmation.</p>;

  return (
    <form onSubmit={submit} className="space-y-4">
      <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="w-full rounded border p-2">
        {services.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.duration_min} min, €{(s.price_cents / 100).toFixed(2)})
          </option>
        ))}
      </select>
      <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="w-full rounded border p-2" />
      <div className="grid grid-cols-4 gap-2">
        {slots.map((s) => (
          <button type="button" key={s} onClick={() => setSlot(s)} className={slot === s ? 'rounded bg-violet-600 p-2 text-white' : 'rounded border p-2'}>
            {format(new Date(s), 'HH:mm')}
          </button>
        ))}
      </div>
      <input placeholder="Full name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded border p-2" />
      <input placeholder="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded border p-2" />
      <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded border p-2" />
      <textarea placeholder="Anything we should know?" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded border p-2" />
      <label className="block text-sm">Intake form (PDF, optional)<input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
      <button disabled={status === 'saving'} className="w-full rounded bg-violet-600 p-3 text-white">Confirm booking</button>
      {status === 'error' && <p className="text-red-600">Something went wrong, please try again.</p>}
    </form>
  );
}

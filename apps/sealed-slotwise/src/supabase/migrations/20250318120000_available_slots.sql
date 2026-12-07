-- Free slots for the public booking page. Runs with the caller's rights and only returns times.

create or replace function public.get_available_slots(p_service_id uuid, p_day date)
returns table (starts_at timestamptz)
language sql
stable
security invoker
as $$
  with svc as (
    select s.duration_min, b.timezone
    from public.services s join public.businesses b on b.id = s.business_id
    where s.id = p_service_id and s.is_published
  )
  select gs as starts_at
  from svc,
       generate_series((p_day + time '09:00') at time zone svc.timezone,
                       (p_day + time '17:00') at time zone svc.timezone,
                       make_interval(mins => svc.duration_min)) gs
  where not exists (
    select 1 from public.bookings bk
    where bk.service_id = p_service_id and bk.starts_at = gs and bk.status <> 'cancelled'
  );
$$;

grant execute on function public.get_available_slots(uuid, date) to anon, authenticated;

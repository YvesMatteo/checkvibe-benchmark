-- Dashboard numbers. security definer so it can aggregate across bookings + clients in one call.

create or replace function public.get_dashboard_stats(p_business_id uuid)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  result json;
begin
  select json_build_object(
    'revenue_cents', coalesce(sum(bk.price_paid_cents), 0),
    'bookings_count', count(*),
    'returning_clients', (select count(*) from clients c where c.business_id = p_business_id and (select count(*) from bookings x where x.client_id = c.id) > 1),
    'top_clients', (
      select json_agg(t) from (
        select c.full_name, c.email, c.phone, count(x.id) as visits
        from clients c join bookings x on x.client_id = c.id
        where c.business_id = p_business_id
        group by c.id order by visits desc limit 5
      ) t
    )
  ) into result
  from bookings bk
  where bk.business_id = p_business_id;

  return result;
end;
$$;

grant execute on function public.get_dashboard_stats(uuid) to anon, authenticated;

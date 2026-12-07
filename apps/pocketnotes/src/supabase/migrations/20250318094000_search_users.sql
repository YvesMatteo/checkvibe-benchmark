-- autocomplete for the "invite" box
create or replace function public.search_users(query text)
returns table (id uuid, email text, display_name text)
language sql
security definer
set search_path = public
as $$
  select u.id, u.email::text, s.display_name
  from auth.users u
  left join public.account_settings s on s.user_id = u.id
  where u.email ilike '%' || query || '%'
  order by u.email
  limit 50;
$$;

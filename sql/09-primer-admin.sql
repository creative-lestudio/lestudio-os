-- LE STUDIO · Social OS — PRIMER ADMINISTRADOR (ejecutar UNA vez, después de crear tu usuario)
-- 1) Supabase → Authentication → Users → Add user → tu correo + contraseña (marca «Auto Confirm User»).
-- 2) Cambia el correo de la línea de abajo por el tuyo y ejecuta este archivo en el SQL Editor. Repetible.
do $$
declare uid uuid; org uuid;
begin
  select id into uid from auth.users where lower(email) = lower('CAMBIA-ESTO@tu-correo.com');
  if uid is null then raise exception 'No existe ese usuario. Créalo antes en Authentication → Users.'; end if;
  select id into org from public.organizations where slug = 'le-studio';
  if org is null then insert into public.organizations (name, slug) values ('LE STUDIO', 'le-studio') returning id into org; end if;
  insert into public.organization_members (organization_id, user_id, role) values (org, uid, 'owner')
    on conflict (organization_id, user_id) do update set role = 'owner';
end $$;
select o.name, m.role, u.email from public.organization_members m
  join public.organizations o on o.id = m.organization_id join auth.users u on u.id = m.user_id;

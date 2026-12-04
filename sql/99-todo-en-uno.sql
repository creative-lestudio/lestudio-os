-- ============================================================================
-- LE STUDIO · Social OS — ESQUEMA BASE (proyecto nuevo de Supabase)
-- Reconstruido a partir de lo que usa la app (app.js / aprobar.js) tras perder el proyecto anterior.
-- Supabase → SQL Editor → New query → pega TODO → Run.   Es repetible (se puede ejecutar más de una vez).
-- Ejecuta este archivo ANTES que 01, 05, 06, 07 y 08 (o usa 99-todo-en-uno.sql, que ya los junta).
--
-- Modelo de acceso:
--   · organization_members.role: 'owner' | 'admin' (equipo) | 'client' (cliente).
--   · Un cliente solo ve las marcas que tiene en brand_members, y de ellas solo lo que ya está
--     «En revisión», aprobado, programado o publicado (las ideas y la producción no se ven).
--   · Tareas, clientes (notas internas) y valores internos son solo para el equipo.
-- ============================================================================
begin;
create extension if not exists pgcrypto with schema extensions;

-- ---------- Tablas ----------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'client' check (role in ('owner','admin','client')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);
create index if not exists organization_members_user_idx on public.organization_members(user_id);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  contact_email text,
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  name text not null,
  logo_url text,
  primary_color text default '#032167',
  secondary_color text,
  website_url text,
  instagram_url text,
  brand_voice text,
  description text,
  created_at timestamptz not null default now()
);
create index if not exists brands_org_idx on public.brands(organization_id);

create table if not exists public.brand_members (
  brand_id uuid not null references public.brands(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (brand_id, user_id)
);

create table if not exists public.content_references (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  title text not null,
  content_type text,
  platform text,
  reference_url text,
  image_url text,
  description text,
  notes text,
  visible_to_client boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists content_references_brand_idx on public.content_references(brand_id);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  title text not null,
  caption text,
  content_type text default 'post',
  platform text default 'instagram',
  status text not null default 'idea' check (status in ('idea','production','review','approved','scheduled','published')),
  scheduled_at timestamptz,
  media_url text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists content_items_brand_idx on public.content_items(brand_id, scheduled_at);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  title text not null,
  description text,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  status text not null default 'pending' check (status in ('pending','in_progress','completed')),
  due_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.content_approvals (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content_items(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','changes_requested')),
  requested_by uuid default auth.uid(),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists content_approvals_content_idx on public.content_approvals(content_id);

create table if not exists public.approval_comments (
  id uuid primary key default gen_random_uuid(),
  approval_id uuid not null references public.content_approvals(id) on delete cascade,
  body text not null,
  author_id uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists approval_comments_approval_idx on public.approval_comments(approval_id);

-- Plan de servicios / periodos / facturación
create table if not exists public.service_plans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid not null unique references public.brands(id) on delete cascade,
  title text not null default 'Plan mensual',
  started_on date not null default current_date,
  currency text not null default 'EUR' check (currency in ('EUR','USD')),
  base_fee numeric check (base_fee is null or base_fee >= 0),
  tax_percent numeric not null default 0 check (tax_percent >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.service_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.service_plans(id) on delete cascade,
  title text not null,
  category text default 'social',
  target_qty numeric not null default 1 check (target_qty > 0),
  unit_label text default 'entregas',
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists service_plan_items_plan_idx on public.service_plan_items(plan_id);

create table if not exists public.service_plan_extras (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.service_plans(id) on delete cascade,
  title text not null,
  unit_price numeric not null default 0 check (unit_price >= 0),
  unit_label text default 'unidad',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.plan_periods (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.service_plans(id) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  status text not null default 'open' check (status in ('open','closed')),
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index if not exists plan_periods_plan_idx on public.plan_periods(plan_id, starts_on);

create table if not exists public.plan_deliveries (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null references public.plan_periods(id) on delete cascade,
  plan_item_id uuid references public.service_plan_items(id) on delete set null,
  title text not null,
  kind text not null default 'included' check (kind in ('included','extra','adjustment')),
  quantity numeric not null default 1 check (quantity > 0),
  unit_price numeric not null default 0,
  status text not null default 'completed' check (status in ('pending','completed','cancelled')),
  completed_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  constraint plan_deliveries_unit_price_chk check (kind = 'adjustment' or unit_price >= 0)
);
create index if not exists plan_deliveries_period_idx on public.plan_deliveries(period_id);

create table if not exists public.plan_invoices (
  id uuid primary key default gen_random_uuid(),
  period_id uuid not null unique references public.plan_periods(id) on delete cascade,
  number text,
  status text not null default 'draft' check (status in ('draft','issued','cancelled')),
  issued_on date,
  due_on date,
  subtotal numeric not null default 0,
  tax_amount numeric not null default 0,
  total_amount numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.plan_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.plan_invoices(id) on delete cascade,
  amount numeric not null check (amount > 0),
  paid_on date not null default current_date,
  method text,
  created_at timestamptz not null default now()
);
create index if not exists plan_payments_invoice_idx on public.plan_payments(invoice_id);

create table if not exists public.brand_metrics (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  platform text not null,
  metric_key text not null,
  metric_label text not null,
  value numeric not null,
  measured_on date not null default current_date,
  period_type text not null default 'month' check (period_type in ('baseline','month','snapshot')),
  source text default 'manual',
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists brand_metrics_brand_idx on public.brand_metrics(brand_id, measured_on desc);

-- ---------- Funciones de permisos ----------
create or replace function public.is_org_admin(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = auth.uid() and m.role in ('owner','admin'));
$$;
create or replace function public.is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organization_members m where m.organization_id = p_org and m.user_id = auth.uid());
$$;
create or replace function public.can_manage_brand(p_brand uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.brands b where b.id = p_brand and public.is_org_admin(b.organization_id));
$$;
create or replace function public.has_brand_access(p_brand uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.can_manage_brand(p_brand)
      or exists (select 1 from public.brand_members bm where bm.brand_id = p_brand and bm.user_id = auth.uid());
$$;
revoke all on function public.is_org_admin(uuid), public.is_org_member(uuid), public.can_manage_brand(uuid), public.has_brand_access(uuid) from public, anon;
grant execute on function public.is_org_admin(uuid), public.is_org_member(uuid), public.can_manage_brand(uuid), public.has_brand_access(uuid) to authenticated;

-- Atajos para las políticas de tablas hijas
create or replace function public.ls_plan_brand(p_plan uuid) returns uuid
language sql stable security definer set search_path = public as $$ select brand_id from public.service_plans where id = p_plan; $$;
create or replace function public.ls_period_brand(p_period uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select p.brand_id from public.plan_periods per join public.service_plans p on p.id = per.plan_id where per.id = p_period; $$;
create or replace function public.ls_invoice_brand(p_invoice uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select public.ls_period_brand(i.period_id) from public.plan_invoices i where i.id = p_invoice; $$;
create or replace function public.ls_content_brand(p_content uuid) returns uuid
language sql stable security definer set search_path = public as $$ select brand_id from public.content_items where id = p_content; $$;
create or replace function public.ls_approval_brand(p_approval uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select public.ls_content_brand(a.content_id) from public.content_approvals a where a.id = p_approval; $$;
revoke all on function public.ls_plan_brand(uuid), public.ls_period_brand(uuid), public.ls_invoice_brand(uuid), public.ls_content_brand(uuid), public.ls_approval_brand(uuid) from public, anon;
grant execute on function public.ls_plan_brand(uuid), public.ls_period_brand(uuid), public.ls_invoice_brand(uuid), public.ls_content_brand(uuid), public.ls_approval_brand(uuid) to authenticated;

-- ---------- Seguridad por filas (RLS) ----------
do $$ declare t text; begin
  foreach t in array array['organizations','organization_members','clients','brands','brand_members','content_references','content_items','tasks',
    'content_approvals','approval_comments','service_plans','service_plan_items','service_plan_extras','plan_periods','plan_deliveries','plan_invoices','plan_payments','brand_metrics']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- organizaciones y miembros
drop policy if exists ls_org_select on public.organizations;
create policy ls_org_select on public.organizations for select to authenticated using (public.is_org_member(id));
drop policy if exists ls_org_update on public.organizations;
create policy ls_org_update on public.organizations for update to authenticated using (public.is_org_admin(id)) with check (public.is_org_admin(id));

drop policy if exists ls_members_select on public.organization_members;
create policy ls_members_select on public.organization_members for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists ls_members_admin on public.organization_members;
create policy ls_members_admin on public.organization_members for all to authenticated
  using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));

-- clientes (solo equipo: llevan notas internas)
drop policy if exists ls_clients_admin on public.clients;
create policy ls_clients_admin on public.clients for all to authenticated
  using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));

-- marcas
drop policy if exists ls_brands_select on public.brands;
create policy ls_brands_select on public.brands for select to authenticated using (public.has_brand_access(id));
drop policy if exists ls_brands_admin on public.brands;
create policy ls_brands_admin on public.brands for all to authenticated
  using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));

drop policy if exists ls_bm_select on public.brand_members;
create policy ls_bm_select on public.brand_members for select to authenticated using (user_id = auth.uid() or public.can_manage_brand(brand_id));
drop policy if exists ls_bm_admin on public.brand_members;
create policy ls_bm_admin on public.brand_members for all to authenticated
  using (public.can_manage_brand(brand_id)) with check (public.can_manage_brand(brand_id));

-- referencias: el cliente solo ve las marcadas como visibles
drop policy if exists ls_refs_admin on public.content_references;
create policy ls_refs_admin on public.content_references for all to authenticated
  using (public.can_manage_brand(brand_id)) with check (public.can_manage_brand(brand_id));
drop policy if exists ls_refs_client on public.content_references;
create policy ls_refs_client on public.content_references for select to authenticated
  using (visible_to_client and public.has_brand_access(brand_id));

-- publicaciones: el cliente solo ve lo que ya está en revisión o más allá
drop policy if exists ls_content_admin on public.content_items;
create policy ls_content_admin on public.content_items for all to authenticated
  using (public.can_manage_brand(brand_id)) with check (public.can_manage_brand(brand_id));
drop policy if exists ls_content_client on public.content_items;
create policy ls_content_client on public.content_items for select to authenticated
  using (status in ('review','approved','scheduled','published') and public.has_brand_access(brand_id));

-- tareas: solo equipo
drop policy if exists ls_tasks_admin on public.tasks;
create policy ls_tasks_admin on public.tasks for all to authenticated
  using (public.can_manage_brand(brand_id)) with check (public.can_manage_brand(brand_id));

-- aprobaciones y comentarios (el cliente decide solo mediante decide_approval)
drop policy if exists ls_appr_admin on public.content_approvals;
create policy ls_appr_admin on public.content_approvals for all to authenticated
  using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));
drop policy if exists ls_appr_client on public.content_approvals;
create policy ls_appr_client on public.content_approvals for select to authenticated
  using (public.has_brand_access(public.ls_content_brand(content_id)));

drop policy if exists ls_comments_select on public.approval_comments;
create policy ls_comments_select on public.approval_comments for select to authenticated
  using (public.has_brand_access(public.ls_approval_brand(approval_id)));
drop policy if exists ls_comments_insert on public.approval_comments;
create policy ls_comments_insert on public.approval_comments for insert to authenticated
  with check (author_id = auth.uid() and public.has_brand_access(public.ls_approval_brand(approval_id)));
drop policy if exists ls_comments_admin on public.approval_comments;
create policy ls_comments_admin on public.approval_comments for all to authenticated
  using (public.can_manage_brand(public.ls_approval_brand(approval_id))) with check (public.can_manage_brand(public.ls_approval_brand(approval_id)));

-- plan y facturación: el equipo gestiona; el cliente solo lee lo de sus marcas
drop policy if exists ls_plans_admin on public.service_plans;
create policy ls_plans_admin on public.service_plans for all to authenticated
  using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));
drop policy if exists ls_plans_client on public.service_plans;
create policy ls_plans_client on public.service_plans for select to authenticated using (public.has_brand_access(brand_id));

drop policy if exists ls_items_admin on public.service_plan_items;
create policy ls_items_admin on public.service_plan_items for all to authenticated
  using (public.can_manage_brand(public.ls_plan_brand(plan_id))) with check (public.can_manage_brand(public.ls_plan_brand(plan_id)));
drop policy if exists ls_items_client on public.service_plan_items;
create policy ls_items_client on public.service_plan_items for select to authenticated using (public.has_brand_access(public.ls_plan_brand(plan_id)));

drop policy if exists ls_extras_admin on public.service_plan_extras;
create policy ls_extras_admin on public.service_plan_extras for all to authenticated
  using (public.can_manage_brand(public.ls_plan_brand(plan_id))) with check (public.can_manage_brand(public.ls_plan_brand(plan_id)));
drop policy if exists ls_extras_client on public.service_plan_extras;
create policy ls_extras_client on public.service_plan_extras for select to authenticated using (public.has_brand_access(public.ls_plan_brand(plan_id)));

drop policy if exists ls_periods_admin on public.plan_periods;
create policy ls_periods_admin on public.plan_periods for all to authenticated
  using (public.can_manage_brand(public.ls_plan_brand(plan_id))) with check (public.can_manage_brand(public.ls_plan_brand(plan_id)));
drop policy if exists ls_periods_client on public.plan_periods;
create policy ls_periods_client on public.plan_periods for select to authenticated using (public.has_brand_access(public.ls_plan_brand(plan_id)));

drop policy if exists ls_deliv_admin on public.plan_deliveries;
create policy ls_deliv_admin on public.plan_deliveries for all to authenticated
  using (public.can_manage_brand(public.ls_period_brand(period_id))) with check (public.can_manage_brand(public.ls_period_brand(period_id)));
drop policy if exists ls_deliv_client on public.plan_deliveries;
create policy ls_deliv_client on public.plan_deliveries for select to authenticated using (public.has_brand_access(public.ls_period_brand(period_id)));

drop policy if exists ls_inv_admin on public.plan_invoices;
create policy ls_inv_admin on public.plan_invoices for all to authenticated
  using (public.can_manage_brand(public.ls_period_brand(period_id))) with check (public.can_manage_brand(public.ls_period_brand(period_id)));
drop policy if exists ls_inv_client on public.plan_invoices;
create policy ls_inv_client on public.plan_invoices for select to authenticated using (public.has_brand_access(public.ls_period_brand(period_id)));

drop policy if exists ls_pay_admin on public.plan_payments;
create policy ls_pay_admin on public.plan_payments for all to authenticated
  using (public.can_manage_brand(public.ls_invoice_brand(invoice_id))) with check (public.can_manage_brand(public.ls_invoice_brand(invoice_id)));
drop policy if exists ls_pay_client on public.plan_payments;
create policy ls_pay_client on public.plan_payments for select to authenticated using (public.has_brand_access(public.ls_invoice_brand(invoice_id)));

drop policy if exists ls_metrics_admin on public.brand_metrics;
create policy ls_metrics_admin on public.brand_metrics for all to authenticated
  using (public.can_manage_brand(brand_id)) with check (public.can_manage_brand(brand_id));
drop policy if exists ls_metrics_client on public.brand_metrics;
create policy ls_metrics_client on public.brand_metrics for select to authenticated using (public.has_brand_access(brand_id));

-- ---------- Un periodo cerrado no admite cambios en sus trabajos ----------
create or replace function public.ls_lock_closed_period() returns trigger
language plpgsql security definer set search_path = public as $$
declare pid uuid; st text;
begin
  pid := case when tg_op = 'DELETE' then old.period_id else new.period_id end;
  select status into st from public.plan_periods where id = pid;
  if st = 'closed' then raise exception 'Este periodo está cerrado y no puede modificarse.'; end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end $$;
revoke all on function public.ls_lock_closed_period() from public, anon, authenticated;
drop trigger if exists ls_lock_deliveries on public.plan_deliveries;
create trigger ls_lock_deliveries before insert or update or delete on public.plan_deliveries
  for each row execute function public.ls_lock_closed_period();

-- ---------- RPC: decidir una aprobación (cliente o equipo) ----------
create or replace function public.decide_approval(p_approval uuid, p_decision text)
returns void language plpgsql security definer set search_path = public as $$
declare a record; b uuid;
begin
  if p_decision not in ('approved','changes_requested') then raise exception 'Decisión no válida'; end if;
  select * into a from public.content_approvals where id = p_approval for update;
  if a.id is null then raise exception 'Aprobación no encontrada'; end if;
  b := public.ls_content_brand(a.content_id);
  if auth.uid() is null or not public.has_brand_access(b) then raise exception 'No autorizado'; end if;
  if a.status <> 'pending' then raise exception 'Esta aprobación ya no está pendiente'; end if;
  update public.content_approvals set status = p_decision, decided_by = auth.uid(), decided_at = now() where id = p_approval;
  update public.content_items set status = case when p_decision = 'approved' then 'approved' else 'production' end where id = a.content_id;
end $$;
revoke all on function public.decide_approval(uuid, text) from public, anon;
grant execute on function public.decide_approval(uuid, text) to authenticated;

-- ---------- RPC: cerrar un periodo y crear el borrador de factura (importe calculado en el servidor) ----------
create or replace function public.close_plan_period(p_period uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare per record; pl record; ext numeric; adj numeric; sub numeric; tx numeric; inv uuid;
begin
  select * into per from public.plan_periods where id = p_period for update;
  if per.id is null then raise exception 'Periodo no encontrado'; end if;
  select * into pl from public.service_plans where id = per.plan_id;
  if not public.is_org_admin(pl.organization_id) then raise exception 'No autorizado'; end if;
  if per.status = 'closed' then raise exception 'El periodo ya está cerrado'; end if;
  if pl.base_fee is null then raise exception 'Define la cuota del plan antes de cerrar el periodo'; end if;
  select coalesce(sum(case when kind = 'extra' then unit_price * quantity end), 0),
         coalesce(sum(case when kind = 'adjustment' then unit_price * quantity end), 0)
    into ext, adj from public.plan_deliveries where period_id = p_period and status = 'completed';
  sub := pl.base_fee + ext + adj;
  tx := sub * coalesce(pl.tax_percent, 0) / 100;
  insert into public.plan_invoices (period_id, status, subtotal, tax_amount, total_amount)
    values (p_period, 'draft', sub, tx, sub + tx)
    on conflict (period_id) do nothing returning id into inv;
  update public.plan_periods set status = 'closed', closed_at = now() where id = p_period;
  return inv;
end $$;
revoke all on function public.close_plan_period(uuid) from public, anon;
grant execute on function public.close_plan_period(uuid) to authenticated;

-- ---------- Imágenes públicas (logos, referencias, piezas) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brand-public', 'brand-public', true, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/png','image/jpeg','image/webp'];

drop policy if exists ls_storage_insert on storage.objects;
create policy ls_storage_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'brand-public' and exists (select 1 from public.organization_members m where m.user_id = auth.uid() and m.role in ('owner','admin')));
drop policy if exists ls_storage_delete on storage.objects;
create policy ls_storage_delete on storage.objects for delete to authenticated
  using (bucket_id = 'brand-public' and exists (select 1 from public.organization_members m where m.user_id = auth.uid() and m.role in ('owner','admin')));

commit;
notify pgrst, 'reload schema';

-- Comprobación: debe devolver 18 tablas y las 5 funciones
select (select count(*) from information_schema.tables where table_schema='public' and table_name in
  ('organizations','organization_members','clients','brands','brand_members','content_references','content_items','tasks','content_approvals',
   'approval_comments','service_plans','service_plan_items','service_plan_extras','plan_periods','plan_deliveries','plan_invoices','plan_payments','brand_metrics')) as tablas,
  (select count(*) from pg_proc where proname in ('is_org_admin','has_brand_access','can_manage_brand','decide_approval','close_plan_period')) as funciones;

-- ============================================================================
-- LE STUDIO · Social OS v2.5 — MIGRACIÓN (ejecutar ANTES de subir la web nueva)
-- Supabase → SQL Editor → pega todo → Run.   Es idempotente (se puede repetir).
-- Haz una copia de seguridad antes (Database → Backups).
-- Supuestos sobre tu esquema (por lo que usa la app): organization_members(organization_id,user_id,role),
-- service_plans(id,organization_id,brand_id,...), service_plan_items(id,plan_id,...),
-- plan_periods(id,plan_id,starts_on,ends_on,status), plan_deliveries(id,period_id,kind,unit_price,...),
-- plan_invoices(id,period_id,...), plan_payments(id,invoice_id,...), content_items, content_approvals(organization_id,...).
-- ============================================================================
begin;

-- 0) Ayudante de rol: ¿el usuario actual es owner/admin de esa organización?
create or replace function public.ls_is_admin(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = auth.uid() and m.role in ('owner','admin')
  );
$$;
revoke all on function public.ls_is_admin(uuid) from public, anon;
grant execute on function public.ls_is_admin(uuid) to authenticated;

-- 1) Valor interno de cada servicio (allocation) en una tabla SOLO-ADMIN.
--    Hoy vive en service_plan_items, que también leen los clientes.
create table if not exists public.service_plan_item_values (
  item_id uuid primary key references public.service_plan_items(id) on delete cascade,
  allocation numeric
);
alter table public.service_plan_item_values enable row level security;
drop policy if exists ls_item_values_admin on public.service_plan_item_values;
create policy ls_item_values_admin on public.service_plan_item_values
  for all to authenticated
  using (exists (select 1 from public.service_plan_items i join public.service_plans p on p.id = i.plan_id
                 where i.id = item_id and public.ls_is_admin(p.organization_id)))
  with check (exists (select 1 from public.service_plan_items i join public.service_plans p on p.id = i.plan_id
                 where i.id = item_id and public.ls_is_admin(p.organization_id)));
grant select, insert, update, delete on public.service_plan_item_values to authenticated;

do $$ begin
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='service_plan_items' and column_name='allocation') then
    insert into public.service_plan_item_values (item_id, allocation)
    select id, allocation from public.service_plan_items where allocation is not null
    on conflict (item_id) do nothing;
  end if;
end $$;

-- 2) Imagen / pieza de cada publicación (para que el cliente vea lo que aprueba).
alter table public.content_items add column if not exists media_url text;

-- 3) Permitir descuentos: solo los AJUSTES pueden tener precio negativo.
--    (Elimina cualquier CHECK previo que mencione unit_price y pone uno nuevo.)
do $$ declare c record; begin
  for c in select conname from pg_constraint
           where conrelid = 'public.plan_deliveries'::regclass and contype = 'c'
             and pg_get_constraintdef(oid) ilike '%unit_price%'
  loop execute format('alter table public.plan_deliveries drop constraint %I', c.conname); end loop;
end $$;
alter table public.plan_deliveries
  add constraint plan_deliveries_unit_price_chk check (kind = 'adjustment' or unit_price >= 0);

-- 4) Registro de actividad (quién cambió qué y cuándo). Solo lo leen los admins; solo lo escriben los triggers.
create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  organization_id uuid,
  actor_id uuid,
  entity text not null,
  entity_id uuid,
  action text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_log_org_created on public.activity_log (organization_id, created_at desc);
alter table public.activity_log enable row level security;
drop policy if exists ls_activity_read on public.activity_log;
create policy ls_activity_read on public.activity_log for select to authenticated
  using (organization_id is not null and public.ls_is_admin(organization_id));
revoke insert, update, delete on public.activity_log from authenticated, anon;
grant select on public.activity_log to authenticated;

create or replace function public.ls_log_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare r jsonb; d jsonb; org uuid;
begin
  if tg_op = 'DELETE' then r := to_jsonb(old); d := jsonb_build_object('old', r);
  elsif tg_op = 'UPDATE' then r := to_jsonb(new); d := jsonb_build_object('old', to_jsonb(old), 'new', r);
  else r := to_jsonb(new); d := jsonb_build_object('new', r); end if;

  org := nullif(r->>'organization_id', '')::uuid;
  if org is null then
    if tg_table_name = 'plan_periods' then
      select p.organization_id into org from public.service_plans p where p.id = (r->>'plan_id')::uuid;
    elsif tg_table_name in ('plan_invoices','plan_deliveries') then
      select p.organization_id into org from public.plan_periods per join public.service_plans p on p.id = per.plan_id
      where per.id = (r->>'period_id')::uuid;
    elsif tg_table_name = 'plan_payments' then
      select p.organization_id into org from public.plan_invoices i
        join public.plan_periods per on per.id = i.period_id join public.service_plans p on p.id = per.plan_id
      where i.id = (r->>'invoice_id')::uuid;
    end if;
  end if;

  insert into public.activity_log (organization_id, actor_id, entity, entity_id, action, detail)
  values (org, auth.uid(), tg_table_name, nullif(r->>'id','')::uuid, lower(tg_op), d);
  if tg_op = 'DELETE' then return old; else return new; end if;
end $$;
revoke all on function public.ls_log_change() from public, anon, authenticated;

do $$ declare t text; begin
  foreach t in array array['service_plans','plan_periods','plan_deliveries','plan_invoices','plan_payments','content_approvals','brands','clients']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists ls_audit on public.%I', t);
      execute format('create trigger ls_audit after insert or update or delete on public.%I for each row execute function public.ls_log_change()', t);
    end if;
  end loop;
end $$;

commit;

-- Comprobación rápida (debe devolver filas/true):
-- select count(*) from public.service_plan_item_values;
-- select column_name from information_schema.columns where table_name='content_items' and column_name='media_url';

-- ============================================================================
-- LE STUDIO · Social OS v2.6 — ENLACES DE APROBACIÓN (el cliente aprueba sin contraseña)
-- Supabase → SQL Editor → pega todo → Run. Es repetible.
-- Requiere: tablas content_approvals, content_items, approval_comments, la función
-- public.decide_approval(p_approval, p_decision) y public.has_brand_access(brand_id) (ya las tienes).
-- Seguridad: el enlace lleva un código aleatorio de 192 bits; en la BD solo se guarda su huella (hash).
-- Caduca (7 días por defecto) y se invalida tras usarse. Solo permite aprobar / pedir cambios de UNA pieza.
-- ============================================================================
begin;
create extension if not exists pgcrypto with schema extensions;

create or replace function public.ls_is_admin(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = auth.uid() and m.role in ('owner','admin'));
$$;
revoke all on function public.ls_is_admin(uuid) from public, anon;
grant execute on function public.ls_is_admin(uuid) to authenticated;

create table if not exists public.approval_links (
  id uuid primary key default gen_random_uuid(),
  approval_id uuid not null references public.content_approvals(id) on delete cascade,
  user_id uuid not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists approval_links_approval_idx on public.approval_links(approval_id);
alter table public.approval_links enable row level security;
revoke all on public.approval_links from anon, authenticated;
grant select on public.approval_links to authenticated;
drop policy if exists ls_links_admin_read on public.approval_links;
create policy ls_links_admin_read on public.approval_links for select to authenticated
  using (exists (select 1 from public.content_approvals a where a.id = approval_id and public.ls_is_admin(a.organization_id)));

-- Admin: crea un enlace para una aprobación y devuelve el código (solo se ve una vez).
create or replace function public.create_approval_link(p_approval uuid, p_email text, p_days int default 7)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare a record; uid uuid; tok text; ok boolean; old text; oldsub text;
begin
  select ap.id, ap.organization_id, ap.status, ci.brand_id into a
    from public.content_approvals ap join public.content_items ci on ci.id = ap.content_id where ap.id = p_approval;
  if a.id is null then raise exception 'Aprobación no encontrada'; end if;
  if not public.ls_is_admin(a.organization_id) then raise exception 'No autorizado'; end if;
  if a.status <> 'pending' then raise exception 'Esta aprobación ya no está pendiente'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then raise exception 'No existe ninguna cuenta con ese email. Invita primero al cliente.'; end if;
  old := current_setting('request.jwt.claims', true); oldsub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
  select public.has_brand_access(a.brand_id) into ok;
  perform set_config('request.jwt.claims', coalesce(old, ''), true); perform set_config('request.jwt.claim.sub', coalesce(oldsub, ''), true);
  if not coalesce(ok, false) then raise exception 'Ese usuario no tiene acceso a esta marca'; end if;
  tok := encode(gen_random_bytes(24), 'hex');
  insert into public.approval_links(approval_id, user_id, token_hash, expires_at)
    values (p_approval, uid, encode(digest(tok, 'sha256'), 'hex'), now() + make_interval(days => greatest(1, least(coalesce(p_days, 7), 30))));
  return tok;
end $$;
revoke all on function public.create_approval_link(uuid, text, int) from public, anon;
grant execute on function public.create_approval_link(uuid, text, int) to authenticated;

-- Público: lee lo necesario para mostrar la pieza (nada más).
create or replace function public.get_approval_by_token(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare l record; r jsonb;
begin
  select * into l from public.approval_links where token_hash = encode(digest(coalesce(p_token,''), 'sha256'), 'hex');
  if l.id is null then return jsonb_build_object('state', 'invalid'); end if;
  if l.expires_at < now() then return jsonb_build_object('state', 'expired'); end if;
  select jsonb_build_object(
    'state', case when ap.status = 'pending' and l.used_at is null then 'open' else 'done' end,
    'status', ap.status,
    'title', ci.title, 'caption', ci.caption, 'platform', ci.platform, 'format', ci.content_type,
    'scheduled_at', ci.scheduled_at, 'media_url', ci.media_url,
    'brand', b.name, 'color', b.primary_color, 'logo', b.logo_url,
    'comments', coalesce((select jsonb_agg(jsonb_build_object('body', c.body, 'at', c.created_at, 'mine', c.author_id = l.user_id) order by c.created_at)
                          from public.approval_comments c where c.approval_id = ap.id), '[]'::jsonb))
  into r
  from public.content_approvals ap join public.content_items ci on ci.id = ap.content_id
  join public.brands b on b.id = ci.brand_id where ap.id = l.approval_id;
  return r;
end $$;
revoke all on function public.get_approval_by_token(text) from public;
grant execute on function public.get_approval_by_token(text) to anon, authenticated;

-- Público: decide. Reutiliza TU función decide_approval, actuando como el usuario cliente del enlace.
create or replace function public.decide_approval_by_token(p_token text, p_decision text, p_comment text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare l record; old text; oldsub text; txt text := nullif(trim(coalesce(p_comment, '')), '');
begin
  if p_decision not in ('approved', 'changes_requested') then raise exception 'Decisión no válida'; end if;
  if p_decision = 'changes_requested' and txt is null then raise exception 'Cuéntanos qué cambios necesitas'; end if;
  if txt is not null and length(txt) > 2000 then raise exception 'Comentario demasiado largo'; end if;
  select * into l from public.approval_links where token_hash = encode(digest(coalesce(p_token,''), 'sha256'), 'hex') for update;
  if l.id is null or l.expires_at < now() or l.used_at is not null then raise exception 'Enlace no válido o caducado'; end if;
  old := current_setting('request.jwt.claims', true); oldsub := current_setting('request.jwt.claim.sub', true);
  perform set_config('request.jwt.claims', json_build_object('sub', l.user_id, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', l.user_id::text, true);
  if txt is not null then
    insert into public.approval_comments(approval_id, body, author_id) values (l.approval_id, txt, l.user_id);
  end if;
  perform public.decide_approval(l.approval_id, p_decision);
  perform set_config('request.jwt.claims', coalesce(old, ''), true); perform set_config('request.jwt.claim.sub', coalesce(oldsub, ''), true);
  update public.approval_links set used_at = now() where id = l.id;
  return jsonb_build_object('ok', true, 'decision', p_decision);
end $$;
revoke all on function public.decide_approval_by_token(text, text, text) from public;
grant execute on function public.decide_approval_by_token(text, text, text) to anon, authenticated;

commit;
notify pgrst, 'reload schema';

select proname as funcion_creada from pg_proc where proname in ('create_approval_link','get_approval_by_token','decide_approval_by_token') order by 1;

-- ============================================================================
-- LE STUDIO · Social OS v2.6 — AVISOS POR EMAIL (cola de envío)
-- Paso 1 de 2. Esto solo CREA la cola y los disparadores. El envío lo hace la Edge Function
-- «notify-outbox» (ver supabase/functions/notify-outbox/index.ts y la guía LEEME). Repetible.
-- Quién recibe qué:
--   · Cliente: nueva publicación por aprobar · comentario del equipo
--   · Equipo (owner/admin): el cliente aprobó o pidió cambios · comentario del cliente
-- ============================================================================
begin;

create table if not exists public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  email text not null,
  kind text not null,
  title text not null,
  body text not null default '',
  link text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text
);
create index if not exists notification_outbox_pending_idx on public.notification_outbox(created_at) where sent_at is null;
alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from anon, authenticated;   -- solo la Edge Function (service role)

-- Preferencias: cada usuario puede silenciar los avisos por email.
create table if not exists public.notification_prefs (
  user_id uuid primary key default auth.uid(),
  email_enabled boolean not null default true
);
alter table public.notification_prefs enable row level security;
drop policy if exists ls_prefs_own on public.notification_prefs;
create policy ls_prefs_own on public.notification_prefs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.notification_prefs to authenticated;

-- Clientes de una marca (usa tu función has_brand_access actuando como cada usuario no-admin de la organización).
create or replace function public.ls_brand_clients(p_org uuid, p_brand uuid)
returns setof uuid language plpgsql security definer set search_path = public as $$
declare r record; old text; oldsub text; ok boolean;
begin
  old := current_setting('request.jwt.claims', true); oldsub := current_setting('request.jwt.claim.sub', true);
  for r in select distinct user_id from public.organization_members where organization_id = p_org and role not in ('owner','admin') loop
    perform set_config('request.jwt.claims', json_build_object('sub', r.user_id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', r.user_id::text, true);
    select public.has_brand_access(p_brand) into ok;
    if coalesce(ok, false) then return next r.user_id; end if;
  end loop;
  perform set_config('request.jwt.claims', coalesce(old, ''), true); perform set_config('request.jwt.claim.sub', coalesce(oldsub, ''), true);
  return;
end $$;
revoke all on function public.ls_brand_clients(uuid, uuid) from public, anon, authenticated;

create or replace function public.ls_enqueue(p_users uuid[], p_kind text, p_title text, p_body text, p_link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notification_outbox(user_id, email, kind, title, body, link)
  select u.id, u.email, p_kind, p_title, p_body, p_link
  from auth.users u
  where u.id = any(p_users) and u.email is not null
    and coalesce((select email_enabled from public.notification_prefs p where p.user_id = u.id), true);
$$;
revoke all on function public.ls_enqueue(uuid[], text, text, text, text) from public, anon, authenticated;

create or replace function public.ls_trg_approval() returns trigger language plpgsql security definer set search_path = public as $$
declare ci record; br text; admins uuid[]; clients uuid[]; site text := 'https://social.lestudio-crea.com/';
begin
  select c.title, c.brand_id into ci from public.content_items c where c.id = new.content_id;
  select name into br from public.brands where id = ci.brand_id;
  if tg_op = 'INSERT' and new.status = 'pending' then
    select coalesce(array_agg(x), '{}') into clients from public.ls_brand_clients(new.organization_id, ci.brand_id) x;
    perform public.ls_enqueue(clients, 'review_requested', 'Tienes una publicación por aprobar', br || ' · «' || coalesce(ci.title, 'Publicación') || '»', site);
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status in ('approved', 'changes_requested') then
    select coalesce(array_agg(user_id), '{}') into admins from public.organization_members where organization_id = new.organization_id and role in ('owner','admin');
    perform public.ls_enqueue(admins, 'decided',
      case when new.status = 'approved' then 'Publicación aprobada' else 'El cliente pide cambios' end,
      br || ' · «' || coalesce(ci.title, 'Publicación') || '»', site);
  end if;
  return new;
end $$;
drop trigger if exists ls_notify_approval on public.content_approvals;
create trigger ls_notify_approval after insert or update of status on public.content_approvals
  for each row execute function public.ls_trg_approval();

create or replace function public.ls_trg_comment() returns trigger language plpgsql security definer set search_path = public as $$
declare ap record; ci record; br text; by_admin boolean; us uuid[]; site text := 'https://social.lestudio-crea.com/';
begin
  select a.organization_id, a.content_id into ap from public.content_approvals a where a.id = new.approval_id;
  if ap.content_id is null then return new; end if;
  select c.title, c.brand_id into ci from public.content_items c where c.id = ap.content_id;
  select name into br from public.brands where id = ci.brand_id;
  select exists(select 1 from public.organization_members where organization_id = ap.organization_id and user_id = new.author_id and role in ('owner','admin')) into by_admin;
  if by_admin then
    select coalesce(array_agg(x), '{}') into us from public.ls_brand_clients(ap.organization_id, ci.brand_id) x;
    perform public.ls_enqueue(us, 'comment', 'Nuevo comentario de LE STUDIO', br || ' · «' || coalesce(ci.title, '') || '»: ' || left(new.body, 160), site);
  else
    select coalesce(array_agg(user_id), '{}') into us from public.organization_members where organization_id = ap.organization_id and role in ('owner','admin');
    perform public.ls_enqueue(us, 'comment', 'Nuevo comentario del cliente', br || ' · «' || coalesce(ci.title, '') || '»: ' || left(new.body, 160), site);
  end if;
  return new;
end $$;
drop trigger if exists ls_notify_comment on public.approval_comments;
create trigger ls_notify_comment after insert on public.approval_comments
  for each row execute function public.ls_trg_comment();

commit;
notify pgrst, 'reload schema';
select 'cola de avisos lista' as resultado, (select count(*) from public.notification_outbox) as pendientes;

-- LE STUDIO · Social OS — permiso para que los ADMIN borren publicaciones y tareas de SU organización.
-- Supabase → SQL Editor → pega todo → Run. Repetible.
begin;

drop policy if exists "LS admins delete content" on public.content_items;
create policy "LS admins delete content" on public.content_items
  for delete to authenticated
  using (exists (select 1 from public.brands b where b.id = content_items.brand_id and public.is_org_admin(b.organization_id)));

drop policy if exists "LS admins delete tasks" on public.tasks;
create policy "LS admins delete tasks" on public.tasks
  for delete to authenticated
  using (exists (select 1 from public.brands b where b.id = tasks.brand_id and public.is_org_admin(b.organization_id)));

-- Si la publicación tiene aprobaciones, que se borren con ella (en vez de bloquear el borrado).
do $$
declare c text;
begin
  select conname into c from pg_constraint
   where conrelid = 'public.content_approvals'::regclass and contype = 'f'
     and confrelid = 'public.content_items'::regclass limit 1;
  if c is not null then
    execute format('alter table public.content_approvals drop constraint %I', c);
    alter table public.content_approvals add constraint content_approvals_content_id_fkey
      foreign key (content_id) references public.content_items(id) on delete cascade;
  end if;
end $$;

commit;
notify pgrst, 'reload schema';
select policyname, cmd from pg_policies where schemaname='public' and tablename in ('content_items','tasks') and cmd='DELETE';

-- LE STUDIO · Social OS v2.7 — vincula cada publicación con la referencia de la que salió.
-- Opcional: el planificador funciona sin esto, pero así la ficha de la publicación muestra
-- su referencia de origen y la Biblioteca marca las referencias «En calendario».
-- Supabase → SQL Editor → pega todo → Run. Repetible (se puede ejecutar varias veces).
-- Seguridad: la columna solo guarda un identificador. La referencia en sí sigue protegida
-- por sus propias reglas (el cliente no la ve salvo que la marques como visible).
begin;

alter table public.content_items
  add column if not exists reference_id uuid references public.content_references(id) on delete set null;

create index if not exists content_items_reference_idx on public.content_items (reference_id);

commit;
notify pgrst, 'reload schema';

-- Comprobación (debe devolver una fila «reference_id»):
select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'content_items' and column_name = 'reference_id';

-- ======== 10-cobros.sql ========
-- =====================================================================
-- 10 · Notificaciones de cobro (v2.9.0)  ·  REPETIBLE (se puede ejecutar varias veces)
--  · Datos fiscales del cliente en el plan (nombre, RIF/NIF, dirección, moneda local)
--  · Nota de cobro y tasa de cambio en cada cierre (plan_invoices)
--  · Archivos adjuntos por cierre (facturas de dominios, etc.) visibles para admin y cliente
--  · close_plan_period: ahora emite el cobro directamente (número automático y vencimiento a +5 días)
-- =====================================================================
begin;

alter table public.service_plans
  add column if not exists billing_name text,
  add column if not exists tax_id text,
  add column if not exists billing_address text,
  add column if not exists local_currency text,
  add column if not exists payment_methods text;

alter table public.plan_invoices
  add column if not exists pay_note text,
  add column if not exists exchange_rate numeric check (exchange_rate is null or exchange_rate > 0);

-- ---------- adjuntos de cada cierre ----------
create table if not exists public.plan_invoice_files (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.plan_invoices(id) on delete cascade,
  name text not null,
  url text not null,
  created_at timestamptz not null default now()
);
create index if not exists plan_invoice_files_invoice_idx on public.plan_invoice_files(invoice_id);
alter table public.plan_invoice_files enable row level security;
revoke all on public.plan_invoice_files from anon;
grant select, insert, update, delete on public.plan_invoice_files to authenticated;

drop policy if exists ls_invfile_admin on public.plan_invoice_files;
create policy ls_invfile_admin on public.plan_invoice_files for all to authenticated
  using (public.can_manage_brand(public.ls_invoice_brand(invoice_id))) with check (public.can_manage_brand(public.ls_invoice_brand(invoice_id)));
drop policy if exists ls_invfile_client on public.plan_invoice_files;
create policy ls_invfile_client on public.plan_invoice_files for select to authenticated
  using (public.has_brand_access(public.ls_invoice_brand(invoice_id)));

-- ---------- almacén de adjuntos (PDF o imagen, máx. 10 MB; ruta con identificador imposible de adivinar) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoice-files', 'invoice-files', true, 10485760, array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['application/pdf','image/png','image/jpeg','image/webp'];

drop policy if exists ls_invfiles_insert on storage.objects;
create policy ls_invfiles_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'invoice-files' and exists (select 1 from public.organization_members m where m.user_id = auth.uid() and m.role in ('owner','admin')));
drop policy if exists ls_invfiles_delete on storage.objects;
create policy ls_invfiles_delete on storage.objects for delete to authenticated
  using (bucket_id = 'invoice-files' and exists (select 1 from public.organization_members m where m.user_id = auth.uid() and m.role in ('owner','admin')));

-- ---------- cerrar periodo = emitir el cobro ----------
create or replace function public.close_plan_period(p_period uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare per record; pl record; ext numeric; adj numeric; sub numeric; tx numeric; inv uuid; num text;
begin
  select * into per from public.plan_periods where id = p_period for update;
  if per.id is null then raise exception 'Periodo no encontrado'; end if;
  select * into pl from public.service_plans where id = per.plan_id;
  if not public.is_org_admin(pl.organization_id) then raise exception 'No autorizado'; end if;
  if per.status = 'closed' then raise exception 'El periodo ya está cerrado'; end if;
  if pl.base_fee is null then raise exception 'Define la cuota del plan antes de cerrar el periodo'; end if;
  select coalesce(sum(case when kind = 'extra' then unit_price * quantity end), 0),
         coalesce(sum(case when kind = 'adjustment' then unit_price * quantity end), 0)
    into ext, adj from public.plan_deliveries where period_id = p_period and status = 'completed';
  sub := pl.base_fee + ext + adj;
  tx := sub * coalesce(pl.tax_percent, 0) / 100;
  num := 'LS-' || to_char(per.ends_on, 'YYYYMM') || '-' || upper(substr(replace(p_period::text, '-', ''), 1, 4));
  insert into public.plan_invoices (period_id, number, status, issued_on, due_on, subtotal, tax_amount, total_amount)
    values (p_period, num, 'issued', current_date, current_date + 5, sub, tx, sub + tx)
    on conflict (period_id) do nothing returning id into inv;
  update public.plan_periods set status = 'closed', closed_at = now() where id = p_period;
  return inv;
end $$;
revoke all on function public.close_plan_period(uuid) from public, anon;
grant execute on function public.close_plan_period(uuid) to authenticated;

commit;
notify pgrst, 'reload schema';

select 'OK: cobros listos' as resultado,
  (select count(*) from information_schema.columns where table_name = 'plan_invoices' and column_name in ('pay_note','exchange_rate')) as columnas_cobro,
  (select count(*) from information_schema.tables where table_name = 'plan_invoice_files') as tabla_adjuntos;

-- ======== 11-proyectos.sql ========
begin;

alter table public.brands
  add column if not exists kind text not null default 'social',
  add column if not exists project_status text not null default 'active',
  add column if not exists project_budget numeric check (project_budget is null or project_budget >= 0),
  add column if not exists project_deadline date,
  add column if not exists project_brief text,
  add column if not exists billing_name text,
  add column if not exists tax_id text,
  add column if not exists billing_address text,
  add column if not exists local_currency text,
  add column if not exists payment_methods text;

alter table public.brands drop constraint if exists brands_kind_check;
alter table public.brands add constraint brands_kind_check check (kind in ('social','project'));
alter table public.brands drop constraint if exists brands_project_status_check;
alter table public.brands add constraint brands_project_status_check check (project_status in ('proposal','active','paused','delivered'));

-- ---------- cobros de proyecto ----------
create table if not exists public.project_charges (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  title text not null,
  notes text,
  amount numeric not null default 0 check (amount >= 0),
  tax_percent numeric not null default 0 check (tax_percent >= 0),
  currency text not null default 'EUR' check (currency in ('EUR','USD')),
  number text,
  status text not null default 'issued' check (status in ('issued','cancelled')),
  issued_on date not null default current_date,
  due_on date,
  paid_amount numeric not null default 0 check (paid_amount >= 0),
  paid_on date,
  pay_note text,
  exchange_rate numeric check (exchange_rate is null or exchange_rate > 0),
  created_at timestamptz not null default now()
);
create index if not exists project_charges_brand_idx on public.project_charges(brand_id);

create table if not exists public.project_charge_files (
  id uuid primary key default gen_random_uuid(),
  charge_id uuid not null references public.project_charges(id) on delete cascade,
  name text not null,
  url text not null,
  created_at timestamptz not null default now()
);
create index if not exists project_charge_files_charge_idx on public.project_charge_files(charge_id);

create or replace function public.ls_charge_brand(p_charge uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select brand_id from public.project_charges where id = p_charge; $$;
revoke all on function public.ls_charge_brand(uuid) from public, anon;
grant execute on function public.ls_charge_brand(uuid) to authenticated;

-- ---------- notas rápidas ----------
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  brand_id uuid references public.brands(id) on delete set null,
  body text not null,
  pinned boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists notes_org_idx on public.notes(organization_id, created_at desc);

-- ---------- seguridad por filas ----------
do $$ declare t text; begin
  foreach t in array array['project_charges','project_charge_files','notes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

drop policy if exists ls_pcharge_admin on public.project_charges;
create policy ls_pcharge_admin on public.project_charges for all to authenticated
  using (public.can_manage_brand(brand_id)) with check (public.can_manage_brand(brand_id));
drop policy if exists ls_pcharge_client on public.project_charges;
create policy ls_pcharge_client on public.project_charges for select to authenticated
  using (public.has_brand_access(brand_id) and status = 'issued');

drop policy if exists ls_pcfile_admin on public.project_charge_files;
create policy ls_pcfile_admin on public.project_charge_files for all to authenticated
  using (public.can_manage_brand(public.ls_charge_brand(charge_id))) with check (public.can_manage_brand(public.ls_charge_brand(charge_id)));
drop policy if exists ls_pcfile_client on public.project_charge_files;
create policy ls_pcfile_client on public.project_charge_files for select to authenticated
  using (public.has_brand_access(public.ls_charge_brand(charge_id)));

drop policy if exists ls_notes_admin on public.notes;
create policy ls_notes_admin on public.notes for all to authenticated
  using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));

commit;
notify pgrst, 'reload schema';

select 'OK: proyectos y notas listos' as resultado,
  (select count(*) from information_schema.tables where table_name in ('project_charges','project_charge_files','notes')) as tablas_nuevas,
  (select count(*) from information_schema.columns where table_name = 'brands' and column_name = 'kind') as columna_tipo;

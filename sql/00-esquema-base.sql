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

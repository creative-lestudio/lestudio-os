-- =====================================================================
-- 11 · Clientes por proyecto + notas rápidas (v3.0.0)  ·  REPETIBLE
--  · brands.kind: 'social' (redes, plan mensual) o 'project' (trabajo puntual: web, branding…)
--  · Datos del proyecto (estado, presupuesto, entrega, brief) y datos fiscales en la marca
--  · project_charges: cobros de un proyecto (anticipo, entrega final…) con abonos
--  · project_charge_files: facturas/archivos adjuntos a cada cobro
--  · notes: notas rápidas del equipo (solo admin)
-- =====================================================================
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

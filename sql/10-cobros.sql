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

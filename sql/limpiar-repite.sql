-- ============================================================================
-- LIMPIEZA: deshace lo que 99-todo-en-uno.sql (Social OS) añadió POR ERROR al proyecto de REPITE.
-- Ejecutar SOLO en el proyecto de Repite (keaabqhptkgduynvbhtt). Repetible.
-- NO toca ninguna tabla ni función propia de Repite. La tabla «organizations» ya existía en Repite:
-- solo se quitan las 2 políticas que se le añadieron y se restauran sus permisos originales.
-- ============================================================================
begin;

-- 1) Tablas de Social OS (nombres que Repite no usa)
drop table if exists
  public.plan_payments, public.plan_invoices, public.plan_deliveries, public.plan_periods,
  public.service_plan_item_values, public.service_plan_extras, public.service_plan_items, public.service_plans,
  public.approval_links, public.approval_comments, public.content_approvals,
  public.content_items, public.content_references, public.tasks, public.brand_metrics,
  public.brand_members, public.brands, public.clients, public.organization_members,
  public.activity_log, public.notification_outbox, public.notification_prefs
  cascade;

-- 2) Funciones de Social OS (ninguna coincide con las de Repite)
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in (
             'is_org_admin','is_org_member','can_manage_brand','has_brand_access','decide_approval','close_plan_period',
             'create_approval_link','get_approval_by_token','decide_approval_by_token',
             'ls_is_admin','ls_log_change','ls_lock_closed_period','ls_plan_brand','ls_period_brand','ls_invoice_brand',
             'ls_content_brand','ls_approval_brand','ls_brand_clients','ls_enqueue','ls_trg_approval','ls_trg_comment','ls_open_due_periods')
  loop execute 'drop function if exists ' || f.sig || ' cascade'; end loop;
end $$;

-- 3) «organizations» es de Repite: quita lo añadido y restaura los permisos que tenía
drop policy if exists ls_org_select on public.organizations;
drop policy if exists ls_org_update on public.organizations;
grant all on table public.organizations to anon, authenticated, service_role;

-- 4) Almacenamiento: políticas de Social OS (el bucket vacío «brand-public» se puede borrar a mano, es inofensivo)
do $$ begin
  begin drop policy if exists ls_storage_insert on storage.objects; drop policy if exists ls_storage_delete on storage.objects;
  exception when others then raise notice 'Políticas de storage no eliminadas: %', sqlerrm; end;
  begin delete from storage.buckets where id = 'brand-public' and not exists (select 1 from storage.objects where bucket_id = 'brand-public');
  exception when others then raise notice 'Bucket brand-public no borrado (hazlo en Storage si quieres): %', sqlerrm; end;
end $$;

commit;
notify pgrst, 'reload schema';

-- Comprobación: debe devolver 0 tablas de Social OS y 0 funciones; organizations sigue existiendo
select
  (select count(*) from information_schema.tables where table_schema='public' and table_name in
    ('organization_members','clients','brands','brand_members','content_items','content_references','tasks','content_approvals','approval_comments',
     'service_plans','plan_periods','plan_invoices','brand_metrics','activity_log','notification_outbox')) as tablas_social_os_restantes,
  (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('is_org_admin','has_brand_access','decide_approval','close_plan_period')) as funciones_restantes,
  (select count(*) from public.organizations) as organizaciones_de_repite;

-- V24: área liberada do Diagnóstico. Não ativa plano, não cobra, não altera assinatura.
alter table public.proxiti_customer_plan_grants
 add column if not exists delivery_status text not null default 'aguardando_material'
  check(delivery_status in ('aguardando_material','em_analise','relatorio_pronto')),
 add column if not exists delivery_report text
  check(delivery_report is null or length(delivery_report)<=20000),
 add column if not exists delivery_updated_at timestamptz;

create or replace function public.proxiti_grant_json(g public.proxiti_customer_plan_grants)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',g.id,'user_id',g.user_id,'plan_id',g.plan_id,
  'status',g.status,'source',g.source,'payment_status',g.payment_status,
  'payment_method',g.payment_method,'payment_reference',g.payment_reference,
  'amount_cents',g.amount_cents,'package_snapshot',g.package_snapshot,
  'delivery_status',g.delivery_status,'delivery_report',g.delivery_report,
  'delivery_updated_at',g.delivery_updated_at,
  'starts_at',g.starts_at,'ends_at',g.ends_at,'created_at',g.created_at,'updated_at',g.updated_at)
$$;
revoke all on function public.proxiti_grant_json(public.proxiti_customer_plan_grants) from public,anon,authenticated;

create or replace function public.proxiti_admin_update_diagnostico(
 p_grant uuid,p_delivery_status text,p_delivery_report text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare g public.proxiti_customer_plan_grants%rowtype;v_report text:=nullif(btrim(coalesce(p_delivery_report,'')),'');
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 if p_delivery_status not in ('aguardando_material','em_analise','relatorio_pronto') then
  raise exception 'Status do Diagnóstico inválido';end if;
 if p_delivery_status='relatorio_pronto' and v_report is null then
  raise exception 'Escreva o relatório final com prioridades antes de marcar Relatório pronto';end if;
 select * into g from public.proxiti_customer_plan_grants where id=p_grant for update;
 if not found then raise exception 'Concessão não encontrada';end if;
 if g.plan_id<>'diagnostico' or g.status<>'ativa' then
  raise exception 'Só Diagnóstico liberado pode receber status/relatório';end if;
 update public.proxiti_customer_plan_grants
  set delivery_status=p_delivery_status,delivery_report=v_report,
      delivery_updated_at=now(),updated_at=now()
  where id=p_grant returning * into g;
 insert into public.customer_audit_log(user_id,action,detail)
 values(g.user_id,'diagnostico-atualizado',jsonb_build_object(
  'grant_id',g.id,'delivery_status',g.delivery_status,'actor',(select auth.uid())));
 return public.proxiti_admin_package_state();
end;$$;
revoke all on function public.proxiti_admin_update_diagnostico(uuid,text,text) from public,anon;
grant execute on function public.proxiti_admin_update_diagnostico(uuid,text,text) to authenticated;

select
 exists(select 1 from information_schema.columns where table_schema='public'
  and table_name='proxiti_customer_plan_grants' and column_name='delivery_status') as diagnostico_status,
 exists(select 1 from information_schema.columns where table_schema='public'
  and table_name='proxiti_customer_plan_grants' and column_name='delivery_report') as diagnostico_relatorio,
 to_regprocedure('public.proxiti_admin_update_diagnostico(uuid,text,text)') is not null as admin_atualiza_diagnostico;

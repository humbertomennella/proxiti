-- V26: área liberada da Organização. Não concede plano, não cobra, solicitação pendente continua.
create table if not exists public.proxiti_organizacao_items(
 id uuid primary key default gen_random_uuid(),
 grant_id uuid not null references public.proxiti_customer_plan_grants(id) on delete cascade,
 user_id uuid not null,
 item_key text not null check(item_key in ('contas','acessos','arquivos','backup','responsaveis','vencimentos')),
 status text not null default 'pendente' check(status in ('pendente','em_andamento','conferido')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(grant_id,item_key));
create index if not exists proxiti_organizacao_items_user_idx on public.proxiti_organizacao_items(user_id,grant_id);
alter table public.proxiti_organizacao_items enable row level security;
drop policy if exists proxiti_organizacao_items_own on public.proxiti_organizacao_items;
create policy proxiti_organizacao_items_own on public.proxiti_organizacao_items for select to authenticated using(user_id=(select auth.uid()));
revoke all on public.proxiti_organizacao_items from public,anon;
grant select on public.proxiti_organizacao_items to authenticated;

alter table public.proxiti_customer_plan_grants
 add column if not exists organizacao_final_check text
  check(organizacao_final_check is null or length(organizacao_final_check)<=20000),
 add column if not exists organizacao_next_care text
  check(organizacao_next_care is null or length(organizacao_next_care)<=20000),
 add column if not exists organizacao_updated_at timestamptz;

create or replace function public.proxiti_grant_json(g public.proxiti_customer_plan_grants)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',g.id,'user_id',g.user_id,'plan_id',g.plan_id,
  'status',g.status,'source',g.source,'payment_status',g.payment_status,
  'payment_method',g.payment_method,'payment_reference',g.payment_reference,
  'amount_cents',g.amount_cents,'package_snapshot',g.package_snapshot,
  'delivery_status',g.delivery_status,'delivery_report',g.delivery_report,
  'delivery_updated_at',g.delivery_updated_at,
  'organizacao_final_check',g.organizacao_final_check,
  'organizacao_next_care',g.organizacao_next_care,
  'organizacao_updated_at',g.organizacao_updated_at,
  'starts_at',g.starts_at,'ends_at',g.ends_at,'created_at',g.created_at,'updated_at',g.updated_at)
$$;
revoke all on function public.proxiti_grant_json(public.proxiti_customer_plan_grants) from public,anon,authenticated;

create or replace function public.proxiti_organizacao_item_json(i public.proxiti_organizacao_items)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',i.id,'grant_id',i.grant_id,'user_id',i.user_id,
  'item_key',i.item_key,'status',i.status,'created_at',i.created_at,'updated_at',i.updated_at)$$;
revoke all on function public.proxiti_organizacao_item_json(public.proxiti_organizacao_items) from public,anon,authenticated;

-- Estado cliente = V25 + checklist da Organização.
create or replace function public.proxiti_customer_plan_state()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());s public.customer_subscriptions%rowtype;b public.proxiti_billing_settings%rowtype;
begin
 if not public.proxiti_customer_verified() then raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 perform public.proxiti_subscription_sync(v_uid);
 perform public.proxiti_credit_expiry_warn(v_uid);
 select * into s from public.customer_subscriptions where user_id=v_uid;
 select * into b from public.proxiti_billing_settings where id=true;
 return jsonb_build_object(
  'billing_active',coalesce(b.automatic_enabled,false),
  'billing',jsonb_build_object('automatic_enabled',coalesce(b.automatic_enabled,false),
   'provider',b.provider,'checkout_url',case when b.automatic_enabled then b.checkout_url else null end),
  'packages',coalesce((select jsonb_agg(public.proxiti_plan_package_json(p) order by p.sort_order,p.price_cents)
    from public.proxiti_plan_packages p where p.active),'[]'::jsonb),
  'plans',coalesce((select jsonb_agg(public.proxiti_plan_package_json(p) order by p.sort_order,p.price_cents)
    from public.proxiti_plan_packages p where p.active),'[]'::jsonb),
  'grants',coalesce((select jsonb_agg(public.proxiti_grant_json(g) order by g.created_at desc)
    from public.proxiti_customer_plan_grants g where g.user_id=v_uid),'[]'::jsonb),
  'essencial_reviews',coalesce((select jsonb_agg(public.proxiti_essencial_review_json(r) order by r.created_at desc)
    from (select * from public.proxiti_essencial_reviews where user_id=v_uid order by created_at desc limit 24)r),'[]'::jsonb),
  'organizacao_items',coalesce((select jsonb_agg(public.proxiti_organizacao_item_json(i) order by i.item_key)
    from public.proxiti_organizacao_items i where i.user_id=v_uid),'[]'::jsonb),
  'subscription',case when s.user_id is null or s.status='cancelada' then null else jsonb_build_object(
   'plan',s.plan,'status',s.status,'price_cents',s.price_cents,'billing_active',s.billing_active,
   'cancel_at_period_end',s.cancel_at_period_end,'current_period_start',s.current_period_start,
   'current_period_end',s.current_period_end) end,
  'credit_balance',public.proxiti_credit_balance(v_uid),'credit_cap',5,
  'next_expiry',(select min(expires_at) from public.customer_credit_entries
   where user_id=v_uid and quantity>0 and expires_at>now()),
  'statement',coalesce((select jsonb_agg(jsonb_build_object('kind',e.kind,'quantity',e.quantity,
     'description',e.description,'expires_at',e.expires_at,'created_at',e.created_at) order by e.created_at desc)
    from (select * from public.customer_credit_entries where user_id=v_uid order by created_at desc limit 20)e),'[]'::jsonb));
end;$$;
revoke all on function public.proxiti_customer_plan_state() from public,anon;
grant execute on function public.proxiti_customer_plan_state() to authenticated;

-- Estado admin = V25 + checklist da Organização.
create or replace function public.proxiti_admin_package_state()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 return jsonb_build_object(
  'packages',coalesce((select jsonb_agg(public.proxiti_plan_package_json(p) order by p.sort_order,p.price_cents)
    from public.proxiti_plan_packages p),'[]'::jsonb),
  'customers',coalesce((select jsonb_agg(jsonb_build_object('user_id',c.user_id,'display_name',c.display_name,
     'email',u.email,'phone',c.phone,'city',c.city,'status',c.status,'created_at',c.created_at)
     order by c.created_at desc)
    from public.customer_accounts c join auth.users u on u.id=c.user_id),'[]'::jsonb),
  'grants',coalesce((select jsonb_agg(public.proxiti_grant_json(g) order by g.created_at desc)
    from (select * from public.proxiti_customer_plan_grants order by created_at desc limit 500)g),'[]'::jsonb),
  'essencial_reviews',coalesce((select jsonb_agg(public.proxiti_essencial_review_json(r) order by r.created_at desc)
    from (select * from public.proxiti_essencial_reviews order by created_at desc limit 500)r),'[]'::jsonb),
  'organizacao_items',coalesce((select jsonb_agg(public.proxiti_organizacao_item_json(i) order by i.updated_at desc)
    from (select * from public.proxiti_organizacao_items order by updated_at desc limit 1000)i),'[]'::jsonb),
  'payment_events',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'provider',e.provider,
     'external_id',e.external_id,'user_id',e.user_id,'plan_id',e.plan_id,'grant_id',e.grant_id,
     'status',e.status,'amount_cents',e.amount_cents,'processed_at',e.processed_at,'created_at',e.created_at)
     order by e.created_at desc)
    from (select * from public.proxiti_payment_events order by created_at desc limit 200)e),'[]'::jsonb),
  'billing',(select jsonb_build_object('provider',provider,'automatic_enabled',automatic_enabled,
     'checkout_url',checkout_url,'updated_at',updated_at) from public.proxiti_billing_settings where id=true));
end;$$;
revoke all on function public.proxiti_admin_package_state() from public,anon;
grant execute on function public.proxiti_admin_package_state() to authenticated;

create or replace function public.proxiti_admin_update_organizacao(
 p_grant uuid,p_items jsonb,p_final_check text default null,p_next_care text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare g public.proxiti_customer_plan_grants%rowtype;k text;v text;
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 if p_items is null or jsonb_typeof(p_items)<>'object' then
  raise exception 'Checklist da Organização inválido';end if;
 select * into g from public.proxiti_customer_plan_grants where id=p_grant for update;
 if not found then raise exception 'Concessão não encontrada';end if;
 if g.plan_id<>'organizacao' or g.status not in ('ativa','pausada') then
  raise exception 'Só Organização liberada ou pausada pode receber checklist';end if;
 for k,v in select key,value from jsonb_each_text(p_items) loop
  if k not in ('contas','acessos','arquivos','backup','responsaveis','vencimentos') then
   raise exception 'Item do checklist inválido: %',k;end if;
  if v not in ('pendente','em_andamento','conferido') then
   raise exception 'Status do checklist inválido: %',v;end if;
  insert into public.proxiti_organizacao_items(grant_id,user_id,item_key,status)
  values(g.id,g.user_id,k,v)
  on conflict(grant_id,item_key) do update set status=excluded.status,updated_at=now();
 end loop;
 update public.proxiti_customer_plan_grants
  set organizacao_final_check=nullif(btrim(coalesce(p_final_check,'')),''),
      organizacao_next_care=nullif(btrim(coalesce(p_next_care,'')),''),
      organizacao_updated_at=now(),updated_at=now()
  where id=p_grant returning * into g;
 insert into public.customer_audit_log(user_id,action,detail)
 values(g.user_id,'organizacao-checklist-atualizado',jsonb_build_object(
  'grant_id',g.id,'items',p_items,'actor',(select auth.uid())));
 return public.proxiti_admin_package_state();
end;$$;
revoke all on function public.proxiti_admin_update_organizacao(uuid,jsonb,text,text) from public,anon;
grant execute on function public.proxiti_admin_update_organizacao(uuid,jsonb,text,text) to authenticated;

select to_regclass('public.proxiti_organizacao_items') is not null as organizacao_checklist,
 to_regprocedure('public.proxiti_admin_update_organizacao(uuid,jsonb,text,text)') is not null as admin_atualiza_organizacao,
 exists(select 1 from public.proxiti_customer_plan_grants where plan_id='organizacao' and status='solicitada') as solicitacao_pendente_preservada;

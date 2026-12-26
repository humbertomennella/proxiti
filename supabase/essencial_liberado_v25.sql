-- V25: área liberada do Essencial. Não concede plano, não cobra, solicitação pendente continua.
create table if not exists public.proxiti_essencial_reviews(
 id uuid primary key default gen_random_uuid(),
 grant_id uuid not null references public.proxiti_customer_plan_grants(id) on delete cascade,
 user_id uuid not null,
 status text not null default 'agendada' check(status in ('agendada','em_revisao','relatorio_pronto')),
 report text check(report is null or length(report)<=20000),
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now());
create index if not exists proxiti_essencial_reviews_user_idx on public.proxiti_essencial_reviews(user_id,created_at desc);
alter table public.proxiti_essencial_reviews enable row level security;
drop policy if exists proxiti_essencial_reviews_own on public.proxiti_essencial_reviews;
create policy proxiti_essencial_reviews_own on public.proxiti_essencial_reviews for select to authenticated using(user_id=(select auth.uid()));
revoke all on public.proxiti_essencial_reviews from public,anon;
grant select on public.proxiti_essencial_reviews to authenticated;

create or replace function public.proxiti_essencial_review_json(r public.proxiti_essencial_reviews)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',r.id,'grant_id',r.grant_id,'user_id',r.user_id,'status',r.status,
  'report',r.report,'reviewed_at',r.reviewed_at,'created_at',r.created_at,'updated_at',r.updated_at)$$;
revoke all on function public.proxiti_essencial_review_json(public.proxiti_essencial_reviews) from public,anon,authenticated;

-- Estado cliente = V22/V23 + revisões próprias do Essencial.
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

-- Estado admin = anterior + revisões.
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

create or replace function public.proxiti_admin_update_essencial_review(
 p_grant uuid,p_status text,p_report text default null,p_review uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare g public.proxiti_customer_plan_grants%rowtype;r public.proxiti_essencial_reviews%rowtype;
 v_report text:=nullif(btrim(coalesce(p_report,'')),'');
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 if p_status not in ('agendada','em_revisao','relatorio_pronto') then raise exception 'Status da revisão inválido';end if;
 if p_status='relatorio_pronto' and v_report is null then
  raise exception 'Escreva o relatório da revisão antes de marcar Relatório pronto';end if;
 select * into g from public.proxiti_customer_plan_grants where id=p_grant for update;
 if not found then raise exception 'Concessão não encontrada';end if;
 if g.plan_id<>'essencial' or g.status not in ('ativa','pausada') then
  raise exception 'Só Essencial liberado ou pausado pode receber revisão';end if;
 if p_review is null then
  insert into public.proxiti_essencial_reviews(grant_id,user_id,status,report,reviewed_at)
  values(g.id,g.user_id,p_status,v_report,case when p_status='relatorio_pronto' then now() end)
  returning * into r;
 else
  update public.proxiti_essencial_reviews
   set status=p_status,report=v_report,updated_at=now(),
       reviewed_at=case when p_status='relatorio_pronto' then coalesce(reviewed_at,now()) else reviewed_at end
   where id=p_review and grant_id=g.id returning * into r;
  if not found then raise exception 'Revisão não encontrada para este Essencial';end if;
 end if;
 insert into public.customer_audit_log(user_id,action,detail)
 values(g.user_id,'essencial-revisao-atualizada',jsonb_build_object(
  'grant_id',g.id,'review_id',r.id,'status',r.status,'actor',(select auth.uid())));
 return public.proxiti_admin_package_state();
end;$$;
revoke all on function public.proxiti_admin_update_essencial_review(uuid,text,text,uuid) from public,anon;
grant execute on function public.proxiti_admin_update_essencial_review(uuid,text,text,uuid) to authenticated;

select to_regclass('public.proxiti_essencial_reviews') is not null as essencial_revisoes,
 to_regprocedure('public.proxiti_admin_update_essencial_review(uuid,text,text,uuid)') is not null as admin_atualiza_revisao,
 exists(select 1 from public.proxiti_customer_plan_grants where plan_id='essencial' and status='solicitada') as solicitacao_pendente_preservada;

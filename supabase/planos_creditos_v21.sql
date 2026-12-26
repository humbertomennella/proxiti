-- PROXITI V21 | Planos e créditos completos, sem cobrança (2026-12-25).
-- Arquivo único e idempotente para o SQL Editor do Supabase Central
-- Técnica PROXITI (ref qbqfbrbbsvpftmtfhfab), depois da V20 aplicada.
-- Aditiva. Não redefine proxiti_is_admin()/proxiti_mfa_ready(), não remove
-- MFA, não cobra nada (sem Pix/nota/CNPJ) e não apaga conta/perfil/
-- cliente/chamado. Schema real: customer_accounts(user_id),
-- customer_credit_entries, customer_notifications, support_tickets,
-- customer_ticket_links. Nenhum nome inventado.

-- 0) Pré-voo: V20 precisa estar aplicada.
do $$
declare v_missing text[]:='{}';
begin
 if to_regclass('public.customer_accounts') is null then
  v_missing:=array_append(v_missing,'public.customer_accounts');end if;
 if to_regclass('public.customer_credit_entries') is null then
  v_missing:=array_append(v_missing,'public.customer_credit_entries');end if;
 if to_regclass('public.customer_notifications') is null then
  v_missing:=array_append(v_missing,'public.customer_notifications');end if;
 if to_regclass('public.customer_audit_log') is null then
  v_missing:=array_append(v_missing,'public.customer_audit_log');end if;
 if not exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_is_admin') then
  v_missing:=array_append(v_missing,'public.proxiti_is_admin()');end if;
 if not exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_customer_verified') then
  v_missing:=array_append(v_missing,'public.proxiti_customer_verified()');end if;
 if array_length(v_missing,1)>0 then
  raise exception 'V21 abortada: aplique a V20 antes. Ausente: %',
   array_to_string(v_missing,', ');end if;
end;$$;

-- 1) Assinatura Essencial: uma por conta, ciclo mensal, sem cobrança.
create table if not exists public.customer_subscriptions(
 user_id uuid primary key references public.customer_accounts(user_id) on delete cascade,
 plan text not null default 'essencial' check(plan='essencial'),
 status text not null default 'ativa'
  check(status in ('ativa','pausada','cancelada')),
 price_cents integer not null default 39900 check(price_cents=39900),
 billing_active boolean not null default false check(billing_active=false),
 cancel_at_period_end boolean not null default false,
 current_period_start timestamptz not null default now(),
 current_period_end timestamptz not null default (now()+interval '1 month'),
 paused_at timestamptz,
 cancelled_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(current_period_end>current_period_start)
);
alter table public.customer_subscriptions enable row level security;
revoke all on public.customer_subscriptions from public,anon,authenticated;
grant select on public.customer_subscriptions to authenticated;
drop policy if exists customer_subscription_own_select on public.customer_subscriptions;
create policy customer_subscription_own_select on public.customer_subscriptions
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());

-- 2) Ledger ganha ciclo e descrição para extrato e idempotência.
alter table public.customer_credit_entries
 add column if not exists cycle_key text,
 add column if not exists description text not null default '';
create unique index if not exists customer_credit_cycle_grant_idx
 on public.customer_credit_entries(user_id,cycle_key)
 where kind='concessao-ciclo' and cycle_key is not null;

-- Saldo real: soma do ledger não expirado, teto 5.
create or replace function public.proxiti_credit_balance(p_user uuid)
returns integer language sql stable security definer set search_path='' as $$
 select least(5,greatest(0,coalesce(sum(quantity),0)))::integer
 from public.customer_credit_entries
 where user_id=p_user and (expires_at is null or expires_at>now());
$$;
revoke all on function public.proxiti_credit_balance(uuid) from public,anon,authenticated;

-- Transições de ciclo: cancelamento agendado e renovação mensal.
-- Renovação: 1 crédito acumula, o resto expira, entram 4 novos (teto 5).
create or replace function public.proxiti_subscription_sync(p_user uuid)
returns void language plpgsql security definer set search_path='' as $$
declare s public.customer_subscriptions%rowtype;v_balance integer;v_carry integer;
 v_start timestamptz;v_end timestamptz;v_key text;
begin
 select * into s from public.customer_subscriptions
  where user_id=p_user for update;
 if not found or s.status<>'ativa' or now()<s.current_period_end then return;end if;
 if s.cancel_at_period_end then
  update public.customer_subscriptions
   set status='cancelada',cancelled_at=s.current_period_end,updated_at=now()
   where user_id=p_user;
  insert into public.customer_notifications(user_id,kind,title,body)
   values(p_user,'credito','Essencial cancelado',
    'O cancelamento valeu a partir deste ciclo. Sem fidelidade e sem cobrança.');
  return;end if;
 v_balance:=public.proxiti_credit_balance(p_user);
 v_carry:=least(1,v_balance);
 v_start:=s.current_period_end;
 while v_start+interval '1 month'<=now() loop
  v_start:=v_start+interval '1 month';end loop;
 v_end:=v_start+interval '1 month';
 v_key:='essencial-'||to_char(v_start,'YYYY-MM-DD');
 if v_balance>v_carry then
  insert into public.customer_credit_entries(user_id,kind,quantity,description)
   values(p_user,'expiracao',-(v_balance-v_carry),
    'Créditos do ciclo anterior expiraram (1 acumulou).');end if;
 insert into public.customer_credit_entries
  (user_id,kind,quantity,cycle_key,expires_at,description)
  values(p_user,'concessao-ciclo',4,v_key,v_end,
   '4 créditos do novo ciclo do Essencial.')
  on conflict do nothing;
 update public.customer_subscriptions
  set current_period_start=v_start,current_period_end=v_end,updated_at=now()
  where user_id=p_user;
 insert into public.customer_notifications(user_id,kind,title,body)
  values(p_user,'credito','Novo ciclo do Essencial',
   'Entraram 4 créditos remotos simples. Cobrança ainda não ativa.');
end;$$;
revoke all on function public.proxiti_subscription_sync(uuid) from public,anon,authenticated;

-- Aviso 7 dias antes de expirar, no máximo um por dia por conta.
create or replace function public.proxiti_credit_expiry_warn(p_user uuid)
returns void language plpgsql security definer set search_path='' as $$
declare v_expiry timestamptz;
begin
 select min(expires_at) into v_expiry
  from public.customer_credit_entries
  where user_id=p_user and quantity>0
   and expires_at>now() and expires_at<=now()+interval '7 days';
 if v_expiry is null then return;end if;
 if exists(select 1 from public.customer_notifications
   where user_id=p_user and kind='credito'
    and title='Crédito expirando em até 7 dias'
    and created_at>=date_trunc('day',now())) then return;end if;
 insert into public.customer_notifications(user_id,kind,title,body)
  values(p_user,'credito','Crédito expirando em até 7 dias',
   'Use seu crédito remoto simples antes de '||
   to_char(v_expiry,'DD/MM/YYYY')||'.');
end;$$;
revoke all on function public.proxiti_credit_expiry_warn(uuid) from public,anon,authenticated;

-- 3) Estado completo para o portal: planos, assinatura, saldo, extrato.
create or replace function public.proxiti_customer_plan_state()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());s public.customer_subscriptions%rowtype;
begin
 if not public.proxiti_customer_verified() then
  raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 perform public.proxiti_subscription_sync(v_uid);
 perform public.proxiti_credit_expiry_warn(v_uid);
 select * into s from public.customer_subscriptions where user_id=v_uid;
 return jsonb_build_object(
  'billing_active',false,
  'plans',jsonb_build_array(
   jsonb_build_object('id','diagnostico','label','Diagnóstico','price_cents',14900,
    'detail','Relatório com os problemas em ordem de prioridade. Abatido da organização se contratar em até 15 dias.'),
   jsonb_build_object('id','organizacao','label','Organização em 14 dias','price_cents',89900,
    'detail','R$ 899 até 5 pessoas ou R$ 1.499 até 12. Contas, arquivos, acessos e backup organizados.'),
   jsonb_build_object('id','essencial','label','Essencial','price_cents',39900,
    'detail','Revisão mensal e 4 créditos remotos simples de até 30 min. Sem fidelidade.')),
  'subscription',case when s.user_id is null then null else jsonb_build_object(
   'plan',s.plan,'status',s.status,'price_cents',s.price_cents,
   'billing_active',s.billing_active,
   'cancel_at_period_end',s.cancel_at_period_end,
   'current_period_start',s.current_period_start,
   'current_period_end',s.current_period_end) end,
  'credit_balance',public.proxiti_credit_balance(v_uid),
  'credit_cap',5,
  'next_expiry',(select min(expires_at) from public.customer_credit_entries
   where user_id=v_uid and quantity>0 and expires_at>now()),
  'statement',coalesce((select jsonb_agg(jsonb_build_object(
     'kind',e.kind,'quantity',e.quantity,'description',e.description,
     'expires_at',e.expires_at,'created_at',e.created_at)
     order by e.created_at desc)
    from (select * from public.customer_credit_entries
          where user_id=v_uid order by created_at desc limit 20) e),'[]'::jsonb));
end;$$;
revoke all on function public.proxiti_customer_plan_state() from public,anon;
grant execute on function public.proxiti_customer_plan_state() to authenticated;

-- 4) Ativar Essencial sem cobrança: entra 4 créditos do primeiro ciclo.
create or replace function public.proxiti_customer_activate_essencial()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());s public.customer_subscriptions%rowtype;
 v_start timestamptz:=now();v_end timestamptz:=now()+interval '1 month';
begin
 if not public.proxiti_customer_verified() then
  raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 perform public.proxiti_subscription_sync(v_uid);
 select * into s from public.customer_subscriptions
  where user_id=v_uid for update;
 if found and s.status='ativa' and not s.cancel_at_period_end then
  return public.proxiti_customer_plan_state();end if;
 if found and s.status='pausada' then
  update public.customer_subscriptions
   set status='ativa',paused_at=null,updated_at=now() where user_id=v_uid;
  return public.proxiti_customer_plan_state();end if;
 insert into public.customer_subscriptions
  (user_id,status,current_period_start,current_period_end)
  values(v_uid,'ativa',v_start,v_end)
  on conflict(user_id) do update set status='ativa',
   cancel_at_period_end=false,cancelled_at=null,paused_at=null,
   current_period_start=excluded.current_period_start,
   current_period_end=excluded.current_period_end,updated_at=now();
 insert into public.customer_credit_entries
  (user_id,kind,quantity,cycle_key,expires_at,description)
  values(v_uid,'concessao-ciclo',4,
   'essencial-'||to_char(v_start,'YYYY-MM-DD'),v_end,
   '4 créditos do primeiro ciclo do Essencial.')
  on conflict do nothing;
 insert into public.customer_notifications(user_id,kind,title,body)
  values(v_uid,'credito','Essencial ativado',
   'Entraram 4 créditos remotos simples. Cobrança ainda não ativa: nada será cobrado agora.');
 insert into public.customer_audit_log(user_id,action,detail)
  values(v_uid,'essencial-ativado','{"billing_active":false}'::jsonb);
 return public.proxiti_customer_plan_state();
end;$$;
revoke all on function public.proxiti_customer_activate_essencial() from public,anon;
grant execute on function public.proxiti_customer_activate_essencial() to authenticated;

-- 5) Pausar, retomar e cancelar (cancelamento vale no ciclo seguinte).
create or replace function public.proxiti_customer_pause_essencial()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());
begin
 if not public.proxiti_customer_verified() then
  raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 update public.customer_subscriptions
  set status='pausada',paused_at=now(),updated_at=now()
  where user_id=v_uid and status='ativa';
 if not found then raise exception 'Nenhum Essencial ativo para pausar';end if;
 insert into public.customer_notifications(user_id,kind,title,body)
  values(v_uid,'credito','Essencial pausado',
   'Novos créditos não entram enquanto estiver pausado. Os atuais valem até expirar.');
 return public.proxiti_customer_plan_state();
end;$$;
revoke all on function public.proxiti_customer_pause_essencial() from public,anon;
grant execute on function public.proxiti_customer_pause_essencial() to authenticated;

create or replace function public.proxiti_customer_cancel_essencial()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());s public.customer_subscriptions%rowtype;
begin
 if not public.proxiti_customer_verified() then
  raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 perform public.proxiti_subscription_sync(v_uid);
 select * into s from public.customer_subscriptions
  where user_id=v_uid for update;
 if not found or s.status='cancelada' then
  raise exception 'Nenhum Essencial ativo para cancelar';end if;
 if s.status='pausada' then
  update public.customer_subscriptions
   set status='cancelada',cancelled_at=now(),updated_at=now()
   where user_id=v_uid;
 else
  update public.customer_subscriptions
   set cancel_at_period_end=true,updated_at=now() where user_id=v_uid;
 end if;
 insert into public.customer_notifications(user_id,kind,title,body)
  values(v_uid,'credito','Cancelamento do Essencial registrado',
   'Sem fidelidade: vale a partir do ciclo seguinte. Créditos do ciclo atual valem até o fim dele.');
 insert into public.customer_audit_log(user_id,action,detail)
  values(v_uid,'essencial-cancelamento','{"billing_active":false}'::jsonb);
 return public.proxiti_customer_plan_state();
end;$$;
revoke all on function public.proxiti_customer_cancel_essencial() from public,anon;
grant execute on function public.proxiti_customer_cancel_essencial() to authenticated;

-- 6) Consumo: 1 crédito por remoto simples até 30 min concluído.
-- Admin registra; dono só com chamado próprio já resolvido/encerrado.
create or replace function public.proxiti_customer_consume_credit(
 p_ticket_id uuid,p_user_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());v_owner uuid;v_status text;
begin
 if not public.proxiti_customer_verified() and not public.proxiti_is_admin() then
  raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 select l.user_id,t.status into v_owner,v_status
  from public.customer_ticket_links l
  join public.support_tickets t on t.id=l.ticket_id
  where l.ticket_id=p_ticket_id;
 if v_owner is null then raise exception 'Chamado não vinculado a uma conta';end if;
 if public.proxiti_is_admin() then
  if p_user_id is not null and p_user_id<>v_owner then
   raise exception 'Conta informada não é a dona do chamado';end if;
 elsif v_owner<>v_uid or v_status not in ('resolved','closed') then
  raise exception 'Crédito só é consumido após remoto simples concluído';end if;
 if exists(select 1 from public.customer_credit_entries
   where ticket_id=p_ticket_id and kind='uso-remoto-simples') then
  raise exception 'Este atendimento já consumiu 1 crédito';end if;
 perform public.proxiti_subscription_sync(v_owner);
 if public.proxiti_credit_balance(v_owner)<1 then
  raise exception 'Sem crédito disponível neste ciclo';end if;
 insert into public.customer_credit_entries
  (user_id,kind,quantity,ticket_id,description)
  values(v_owner,'uso-remoto-simples',-1,p_ticket_id,
   '1 crédito usado em atendimento remoto simples de até 30 min.');
 insert into public.customer_notifications(user_id,kind,title,body,ticket_id)
  values(v_owner,'credito','1 crédito usado',
   'Atendimento remoto simples concluído. Veja o saldo no extrato.',p_ticket_id);
 if v_owner=v_uid then return public.proxiti_customer_plan_state();end if;
 return jsonb_build_object('credit_balance',public.proxiti_credit_balance(v_owner));
end;$$;
revoke all on function public.proxiti_customer_consume_credit(uuid,uuid) from public,anon;
grant execute on function public.proxiti_customer_consume_credit(uuid,uuid) to authenticated;

-- 7) Verificação final: tudo true depois de aplicar.
select
 to_regclass('public.customer_subscriptions') is not null as customer_subscriptions,
 to_regclass('public.customer_credit_entries') is not null as customer_credit_entries,
 to_regprocedure('public.proxiti_customer_plan_state()') is not null
  as proxiti_customer_plan_state,
 to_regprocedure('public.proxiti_customer_activate_essencial()') is not null
  as proxiti_customer_activate_essencial,
 to_regprocedure('public.proxiti_customer_pause_essencial()') is not null
  as proxiti_customer_pause_essencial,
 to_regprocedure('public.proxiti_customer_cancel_essencial()') is not null
  as proxiti_customer_cancel_essencial,
 to_regprocedure('public.proxiti_customer_consume_credit(uuid,uuid)') is not null
  as proxiti_customer_consume_credit,
 exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_is_admin') as proxiti_is_admin,
 exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_mfa_ready') as proxiti_mfa_ready;

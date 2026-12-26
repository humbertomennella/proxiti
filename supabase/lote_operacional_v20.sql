-- PROXITI V20 | Lote operacional Minha PROXITI (2026-12-25, corrigida).
-- Arquivo final único e idempotente: pode rodar mais de uma vez no SQL
-- Editor do Supabase Central Técnica PROXITI (ref qbqfbrbbsvpftmtfhfab).
-- Aditiva. Não redefine proxiti_is_admin()/proxiti_mfa_ready(), não remove
-- MFA, não cobra nada e não apaga conta/perfil/cliente/chamado.
--
-- Correção do erro 42P01 (relation "public.proxiti_customers" does not
-- exist): esse nome não existe no schema real nem no código. Os nomes
-- reais, provados nas migrações V15/V18/V19 e no portal, são
-- customer_accounts, customer_devices, customer_ticket_links,
-- commercial_quotes e support_tickets; aceite é
-- customer_quote_acceptances (criada aqui). Não existe proxiti_customers,
-- proxiti_proposal_acceptances, auth_user_id, customer_id, proposal_id,
-- accepted_by_name nem accepted_ip_hash neste schema.

-- 0) Pré-voo: objetos que esta migração NÃO cria precisam já existir.
do $$
declare v_missing text[]:='{}';
begin
 if to_regclass('public.support_tickets') is null then
  v_missing:=array_append(v_missing,'public.support_tickets');end if;
 if not exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_is_admin') then
  v_missing:=array_append(v_missing,'public.proxiti_is_admin()');end if;
 if not exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_mfa_ready') then
  v_missing:=array_append(v_missing,'public.proxiti_mfa_ready(uuid)');end if;
 if not exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_customer_verified') then
  v_missing:=array_append(v_missing,'public.proxiti_customer_verified()');end if;
 if array_length(v_missing,1)>0 then
  raise exception 'V20 abortada: pré-requisito ausente: %',
   array_to_string(v_missing,', ');end if;
end;$$;

-- 1) Pré-requisito versionado: tabelas reais do portal (V15/V19) criadas
--    só se ainda não existirem. Tabela existente não é alterada; tabela
--    recém-criada nasce com RLS ligado e sem grant para anon/authenticated.
do $$
declare v_new boolean;
begin
 v_new:=to_regclass('public.customer_accounts') is null;
 create table if not exists public.customer_accounts(
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check(length(btrim(display_name)) between 2 and 120),
  phone text not null default '' check(length(phone)<=40),
  city text not null default '' check(length(city)<=120),
  preferred_channel text not null default 'email'
   check(preferred_channel in ('email','whatsapp','phone')),
  crm_client_id uuid unique,
  status text not null default 'active' check(status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
 );
 if v_new then
  alter table public.customer_accounts enable row level security;
  revoke all on public.customer_accounts from public,anon,authenticated;
 end if;

 v_new:=to_regclass('public.customer_devices') is null;
 create table if not exists public.customer_devices(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.customer_accounts(user_id) on delete cascade,
  label text not null check(length(btrim(label)) between 2 and 90),
  category text not null check(category in ('desktop','notebook','router','network','printer','phone','other')),
  brand text not null default '' check(length(brand)<=90),
  model text not null default '' check(length(model)<=110),
  notes text not null default '' check(length(notes)<=500),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
 );
 if v_new then
  alter table public.customer_devices enable row level security;
  revoke all on public.customer_devices from public,anon,authenticated;
 end if;

 v_new:=to_regclass('public.customer_ticket_links') is null;
 create table if not exists public.customer_ticket_links(
  ticket_id uuid primary key references public.support_tickets(id) on delete restrict,
  user_id uuid not null references public.customer_accounts(user_id) on delete cascade,
  linked_at timestamptz not null default now()
 );
 if v_new then
  alter table public.customer_ticket_links enable row level security;
  revoke all on public.customer_ticket_links from public,anon,authenticated;
 end if;

 v_new:=to_regclass('public.commercial_quotes') is null;
 create table if not exists public.commercial_quotes(
  id uuid primary key default gen_random_uuid(),
  reference bigint generated always as identity unique,
  ticket_id uuid not null references public.support_tickets(id) on delete restrict,
  parent_quote_id uuid references public.commercial_quotes(id) on delete restrict,
  status text not null default 'draft'
   check(status in ('draft','issued','accepted','declined','cancelled')),
  valid_until date not null default (current_date+7),
  client_notes text not null default '' check(length(client_notes)<=2500),
  internal_notes text not null default '' check(length(internal_notes)<=1800),
  created_by uuid not null,
  issued_at timestamptz,
  accepted_at timestamptz,
  confirmation_channel text check(confirmation_channel is null or confirmation_channel
   in ('email','whatsapp','phone','in_person','other')),
  confirmation_reference text check(confirmation_reference is null or length(confirmation_reference)<=500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
 );
 if v_new then
  alter table public.commercial_quotes enable row level security;
  revoke all on public.commercial_quotes from public,anon,authenticated;
 end if;
end;$$;
create index if not exists customer_devices_owner_idx
 on public.customer_devices(user_id,created_at desc);
create index if not exists customer_links_owner_idx
 on public.customer_ticket_links(user_id,linked_at desc);

-- 2) Créditos Essencial: ledger append-only.
create table if not exists public.customer_credit_entries(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.customer_accounts(user_id) on delete cascade,
 kind text not null check(kind in ('concessao-ciclo','acumulo','uso-remoto-simples','expiracao','ajuste-registrado')),
 quantity integer not null check(quantity between -5 and 5 and quantity<>0),
 ticket_id uuid references public.support_tickets(id) on delete set null,
 expires_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists customer_credit_owner_idx
 on public.customer_credit_entries(user_id,created_at desc);

-- 3) Notificações dentro do portal (sem e-mail prometido).
create table if not exists public.customer_notifications(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.customer_accounts(user_id) on delete cascade,
 kind text not null check(kind in ('chamado','proposta','prazo','credito')),
 title text not null check(length(title) between 3 and 160),
 body text not null default '' check(length(body)<=500),
 ticket_id uuid references public.support_tickets(id) on delete cascade,
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists customer_notifications_owner_idx
 on public.customer_notifications(user_id,created_at desc);

-- 4) Aceite registrado imutável/auditável.
create table if not exists public.customer_quote_acceptances(
 quote_id uuid primary key references public.commercial_quotes(id) on delete restrict,
 user_id uuid not null references public.customer_accounts(user_id) on delete restrict,
 total_cents bigint not null check(total_cents>0),
 responsible_name text not null check(length(btrim(responsible_name)) between 2 and 120),
 accepted_at timestamptz not null default now()
);

-- 5) Exclusão controlada: pedido + auditoria. Nada é apagado aqui.
create table if not exists public.customer_deletion_requests(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.customer_accounts(user_id) on delete restrict,
 target text not null check(target in ('conta','chamado','equipamento')),
 target_id uuid,
 status text not null default 'registrada'
  check(status in ('registrada','confirmada','concluida','recusada')),
 created_at timestamptz not null default now(),
 decided_at timestamptz
);
create table if not exists public.customer_audit_log(
 id uuid primary key default gen_random_uuid(),
 user_id uuid,
 action text not null check(length(action) between 3 and 80),
 detail jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);

alter table public.customer_credit_entries enable row level security;
alter table public.customer_notifications enable row level security;
alter table public.customer_quote_acceptances enable row level security;
alter table public.customer_deletion_requests enable row level security;
alter table public.customer_audit_log enable row level security;
revoke all on public.customer_credit_entries,public.customer_notifications,
 public.customer_quote_acceptances,public.customer_deletion_requests,
 public.customer_audit_log from public,anon,authenticated;
grant select on public.customer_credit_entries,public.customer_notifications,
 public.customer_quote_acceptances,public.customer_deletion_requests
 to authenticated;
-- Policies idempotentes: drop if exists antes de cada create.
drop policy if exists customer_credit_own_select on public.customer_credit_entries;
create policy customer_credit_own_select on public.customer_credit_entries
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());
drop policy if exists customer_notification_own_select on public.customer_notifications;
create policy customer_notification_own_select on public.customer_notifications
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());
drop policy if exists customer_acceptance_own_select on public.customer_quote_acceptances;
create policy customer_acceptance_own_select on public.customer_quote_acceptances
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());
drop policy if exists customer_deletion_own_select on public.customer_deletion_requests;
create policy customer_deletion_own_select on public.customer_deletion_requests
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());

create or replace function public.proxiti_customer_operation_state()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());v_balance integer;v_expiry timestamptz;
begin
 if not public.proxiti_customer_verified() then
  raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 select coalesce(sum(quantity),0),min(expires_at) filter (where quantity>0)
  into v_balance,v_expiry
  from public.customer_credit_entries
  where user_id=v_uid and (expires_at is null or expires_at>now());
 return jsonb_build_object(
  'credit_balance',least(5,greatest(0,v_balance)),
  'credit_cap',5,'next_expiry',v_expiry,
  'notifications',coalesce((select jsonb_agg(jsonb_build_object(
     'id',n.id,'kind',n.kind,'title',n.title,'body',n.body,
     'ticket_id',n.ticket_id,'read_at',n.read_at,'created_at',n.created_at)
     order by n.created_at desc)
    from (select * from public.customer_notifications
          where user_id=v_uid order by created_at desc limit 20) n),'[]'::jsonb));
end;$$;
revoke all on function public.proxiti_customer_operation_state() from public,anon;
grant execute on function public.proxiti_customer_operation_state() to authenticated;

create or replace function public.proxiti_customer_request_deletion(
 p_target text,p_target_id uuid,p_typed text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());v_id uuid;
begin
 if not public.proxiti_customer_verified() then
  raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 if p_target not in ('conta','chamado','equipamento')
    or upper(btrim(coalesce(p_typed,'')))<>'EXCLUIR' then
  raise exception 'Confirmação forte obrigatória: digite EXCLUIR';end if;
 if p_target='chamado' and not exists(select 1
    from public.customer_ticket_links l
    where l.ticket_id=p_target_id and l.user_id=v_uid) then
  raise exception 'Chamado não vinculado à sua conta';end if;
 if p_target='equipamento' and not exists(select 1
    from public.customer_devices d
    where d.id=p_target_id and d.user_id=v_uid) then
  raise exception 'Equipamento não encontrado na sua conta';end if;
 insert into public.customer_deletion_requests(user_id,target,target_id)
  values(v_uid,p_target,case when p_target='conta' then null else p_target_id end)
  returning id into v_id;
 insert into public.customer_audit_log(user_id,action,detail)
  values(v_uid,'exclusao-solicitada',
   jsonb_build_object('request_id',v_id,'target',p_target,'target_id',p_target_id));
 insert into public.customer_notifications(user_id,kind,title,body)
  values(v_uid,'chamado','Pedido de exclusão registrado',
   'A PROXITI confirma com você antes de apagar qualquer dado.');
 return jsonb_build_object('id',v_id,'status','registrada');
end;$$;
revoke all on function public.proxiti_customer_request_deletion(text,uuid,text)
 from public,anon;
grant execute on function public.proxiti_customer_request_deletion(text,uuid,text)
 to authenticated;

-- 6) Verificação final: tudo true depois de aplicar.
select
 to_regclass('public.customer_accounts') is not null as customer_accounts,
 to_regclass('public.customer_devices') is not null as customer_devices,
 to_regclass('public.customer_ticket_links') is not null as customer_ticket_links,
 to_regclass('public.commercial_quotes') is not null as commercial_quotes,
 to_regclass('public.customer_credit_entries') is not null as customer_credit_entries,
 to_regclass('public.customer_notifications') is not null as customer_notifications,
 to_regclass('public.customer_quote_acceptances') is not null as customer_quote_acceptances,
 to_regclass('public.customer_deletion_requests') is not null as customer_deletion_requests,
 to_regclass('public.customer_audit_log') is not null as customer_audit_log,
 to_regprocedure('public.proxiti_customer_operation_state()') is not null
  as proxiti_customer_operation_state,
 to_regprocedure('public.proxiti_customer_request_deletion(text,uuid,text)') is not null
  as proxiti_customer_request_deletion,
 exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_is_admin') as proxiti_is_admin,
 exists(select 1 from pg_proc pr join pg_namespace n on n.oid=pr.pronamespace where n.nspname='public' and pr.proname='proxiti_mfa_ready') as proxiti_mfa_ready;

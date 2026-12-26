-- PROXITI V20 | Lote operacional Minha PROXITI (2026-12-25).
-- Aditiva. Não redefine proxiti_is_admin()/proxiti_mfa_ready(), não remove
-- MFA, não cobra nada e não apaga conta/perfil/cliente.
-- Aplicar no Supabase Central Técnica PROXITI (ref qbqfbrbbsvpftmtfhfab)
-- pelo painel/SQL editor com login admin; o front-end degrada com avisos
-- derivados e regras exibidas enquanto esta migração não estiver aplicada.

-- 1) Créditos Essencial: ledger append-only (saldo = soma dos lançamentos
--    não expirados; 4/mês, 1 acumula, teto 5 — regra no RPC de concessão).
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

-- 2) Notificações dentro do portal (sem e-mail prometido).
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

-- 3) Aceite registrado imutável/auditável (espelho do evento da proposta).
create table if not exists public.customer_quote_acceptances(
 quote_id uuid primary key references public.commercial_quotes(id) on delete restrict,
 user_id uuid not null references public.customer_accounts(user_id) on delete restrict,
 total_cents bigint not null check(total_cents>0),
 responsible_name text not null check(length(btrim(responsible_name)) between 2 and 120),
 accepted_at timestamptz not null default now()
);

-- 4) Exclusão controlada: pedido + auditoria. Nada é apagado por esta
--    migração; execução continua manual e confirmada, preservando o que a
--    lei obriga a guardar.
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
create policy customer_credit_own_select on public.customer_credit_entries
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());
create policy customer_notification_own_select on public.customer_notifications
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());
create policy customer_acceptance_own_select on public.customer_quote_acceptances
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());
create policy customer_deletion_own_select on public.customer_deletion_requests
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());
-- Sem policy de insert/update/delete para authenticated: escrita só via RPC
-- security definer abaixo (aceite e auditoria são append-only na prática).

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

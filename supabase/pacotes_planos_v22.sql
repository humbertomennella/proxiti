-- PROXITI V22 | Pacotes, concessões e pagamento (2026-12-26).
-- Idempotente. Aplicar depois da V21 no Supabase Central Técnica PROXITI.
-- Regra central: cadastro/solicitação NÃO ativa plano. Conteúdo só libera
-- com concessão ativa criada por admin (manual/Pix conferido) ou por evento
-- de pagamento confirmado via webhook service_role. Não redefine
-- proxiti_is_admin()/proxiti_mfa_ready(), não remove MFA e não cobra nada.

do $$
declare v_missing text[]:='{}';
begin
 if to_regclass('public.customer_accounts') is null then v_missing:=array_append(v_missing,'customer_accounts');end if;
 if to_regclass('public.customer_subscriptions') is null then v_missing:=array_append(v_missing,'customer_subscriptions (V21)');end if;
 if to_regclass('public.customer_credit_entries') is null then v_missing:=array_append(v_missing,'customer_credit_entries');end if;
 if to_regclass('public.customer_notifications') is null then v_missing:=array_append(v_missing,'customer_notifications');end if;
 if to_regclass('public.customer_audit_log') is null then v_missing:=array_append(v_missing,'customer_audit_log');end if;
 if not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='proxiti_is_admin') then v_missing:=array_append(v_missing,'proxiti_is_admin()');end if;
 if not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='proxiti_customer_verified') then v_missing:=array_append(v_missing,'proxiti_customer_verified()');end if;
 if array_length(v_missing,1)>0 then raise exception 'V22 abortada, ausente: %',array_to_string(v_missing,', ');end if;
end;$$;

create table if not exists public.proxiti_plan_packages(
 id text primary key check(id ~ '^[a-z0-9][a-z0-9_-]{1,60}$'),
 name text not null check(length(btrim(name)) between 2 and 90),
 kicker text not null default '' check(length(kicker)<=60),
 price_label text not null check(length(btrim(price_label)) between 2 and 90),
 price_cents integer not null check(price_cents>=0),
 summary text not null default '' check(length(summary)<=600),
 included jsonb not null default '[]'::jsonb check(jsonb_typeof(included)='array'),
 excluded jsonb not null default '[]'::jsonb check(jsonb_typeof(excluded)='array'),
 next_step text not null default '' check(length(next_step)<=600),
 deadline text not null default '' check(length(deadline)<=600),
 how_to_use text not null default '' check(length(how_to_use)<=900),
 sort_order integer not null default 100,
 active boolean not null default true,
 version integer not null default 1 check(version>0),
 updated_by uuid,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table if not exists public.proxiti_customer_plan_grants(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.customer_accounts(user_id) on delete cascade,
 plan_id text not null references public.proxiti_plan_packages(id) on delete restrict,
 status text not null default 'solicitada' check(status in ('solicitada','ativa','pausada','cancelada','encerrada')),
 source text not null default 'solicitacao_cliente' check(source in ('solicitacao_cliente','manual','pagamento_automatico')),
 payment_status text not null default 'pendente' check(payment_status in ('pendente','confirmado','sem_cobranca','estornado')),
 payment_method text check(payment_method is null or payment_method in ('pix','cartao','transferencia','dinheiro','outro')),
 payment_reference text check(payment_reference is null or length(payment_reference)<=240),
 amount_cents integer check(amount_cents is null or amount_cents>=0),
 package_snapshot jsonb not null default '{}'::jsonb,
 starts_at timestamptz,
 ends_at timestamptz,
 granted_by uuid,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(ends_at is null or starts_at is null or ends_at>starts_at)
);
create unique index if not exists proxiti_grant_open_unique
 on public.proxiti_customer_plan_grants(user_id,plan_id)
 where status in ('solicitada','ativa','pausada');
create index if not exists proxiti_grant_user_idx
 on public.proxiti_customer_plan_grants(user_id,created_at desc);

create table if not exists public.proxiti_payment_events(
 id uuid primary key default gen_random_uuid(),
 provider text not null check(length(btrim(provider)) between 2 and 60),
 external_id text not null check(length(btrim(external_id)) between 2 and 240),
 user_id uuid references public.customer_accounts(user_id) on delete set null,
 plan_id text references public.proxiti_plan_packages(id) on delete restrict,
 grant_id uuid references public.proxiti_customer_plan_grants(id) on delete set null,
 status text not null check(status in ('recebido','confirmado','recusado','estornado')),
 amount_cents integer check(amount_cents is null or amount_cents>=0),
 payload jsonb not null default '{}'::jsonb,
 processed_at timestamptz,
 created_at timestamptz not null default now(),
 unique(provider,external_id)
);

create table if not exists public.proxiti_billing_settings(
 id boolean primary key default true check(id),
 provider text check(provider is null or length(btrim(provider)) between 2 and 60),
 automatic_enabled boolean not null default false,
 checkout_url text check(checkout_url is null or checkout_url ~ '^https://'),
 updated_by uuid,
 updated_at timestamptz not null default now()
);
insert into public.proxiti_billing_settings(id) values(true) on conflict(id) do nothing;

alter table public.proxiti_plan_packages enable row level security;
alter table public.proxiti_customer_plan_grants enable row level security;
alter table public.proxiti_payment_events enable row level security;
alter table public.proxiti_billing_settings enable row level security;
revoke all on public.proxiti_plan_packages,public.proxiti_customer_plan_grants,
 public.proxiti_payment_events,public.proxiti_billing_settings from public,anon,authenticated;
grant select on public.proxiti_plan_packages,public.proxiti_customer_plan_grants to authenticated;
drop policy if exists proxiti_packages_authenticated_select on public.proxiti_plan_packages;
create policy proxiti_packages_authenticated_select on public.proxiti_plan_packages
 for select to authenticated using(active or public.proxiti_is_admin());
drop policy if exists proxiti_grants_own_select on public.proxiti_customer_plan_grants;
create policy proxiti_grants_own_select on public.proxiti_customer_plan_grants
 for select to authenticated using(user_id=(select auth.uid()) or public.proxiti_is_admin());

-- Catálogo inicial, do menor preço ao maior. Reaplicar não sobrescreve
-- edição feita depois no painel.
insert into public.proxiti_plan_packages
(id,name,kicker,price_label,price_cents,summary,included,excluded,next_step,deadline,how_to_use,sort_order)
values
('diagnostico','Diagnóstico','PARA ENTENDER','R$ 149',14900,
 'Primeiro passo para saber o que está bagunçado e o que resolver primeiro.',
 '["Levantamento guiado de contas, acessos, arquivos, backup, responsáveis e vencimentos","Relatório com problemas em ordem de prioridade","Lista clara do que resolver primeiro","Valor abatido da Organização se contratar em até 15 dias"]'::jsonb,
 '["Não executa a organização completa","Não inclui visita, peça, licença ou atendimento avulso fora do escopo confirmado"]'::jsonb,
 'Solicite o Diagnóstico. A PROXITI confirma escopo e pagamento antes de começar; depois você envia as informações pedidas, sem senhas.',
 'Relatório em até 2 dias úteis após o material completo.',
 'Depois da liberação, acompanhe aqui o guia, o próximo passo e o relatório quando estiver pronto. São cerca de 30–45 minutos do seu lado.',10),
('essencial','Essencial','PARA MANTER EM ORDEM','R$ 399/mês',39900,
 'Para manter tudo em ordem depois de organizado, com revisão mensal e atendimentos remotos simples incluídos.',
 '["Revisão mensal de 45–60 minutos","Relatório de 1 página em até 2 dias úteis","4 créditos mensais de atendimento remoto simples de até 30 min","1 crédito não usado acumula para o mês seguinte, teto de 5","Aviso 7 dias antes de crédito expirar","IA de primeira leitura e orientação simples a qualquer hora","Sem fidelidade"]'::jsonb,
 '["Visita presencial não é crédito e é cobrada à parte","Peças, licenças e serviços além dos créditos exigem preço e teto aprovados antes"]'::jsonb,
 'Solicite o Essencial. Ele só fica ativo depois da confirmação da PROXITI ou do pagamento automático confirmado.',
 'Ciclo mensal a partir da ativação confirmada.',
 'Abra um chamado simples e use 1 crédito por atendimento remoto de até 30 min. O saldo e o extrato ficam nesta página.',20),
('organizacao','Organização em 14 dias','PARA ORGANIZAR','R$ 899 até 5 pessoas · R$ 1.499 até 12',89900,
 'A PROXITI arruma contas, arquivos, acessos e backup. Você só aprova e confere.',
 '["Organização de contas, acessos, arquivos, backup, responsáveis e vencimentos","Execução dos itens técnicos aprovados","Acompanhamento e registro das decisões","Teste de backup combinado","Entrega organizada para manter depois"]'::jsonb,
 '["Não inclui peça, licença ou serviço fora do escopo aprovado","Formatação com dados só com backup confirmado e autorização registrada"]'::jsonb,
 'Solicite a Organização. A PROXITI confirma tamanho da equipe, escopo, preço final e agenda antes de começar.',
 '14 dias corridos depois que contrato, responsável, agenda, lista inicial, acessos mínimos sem senha e janela de teste de backup estiverem prontos.',
 'Você aprova e confere em cerca de 1–2 horas distribuídas nos 14 dias. O conteúdo liberado e o próximo passo ficam nesta página.',30)
on conflict(id) do nothing;

create or replace function public.proxiti_plan_package_json(p public.proxiti_plan_packages)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',p.id,'name',p.name,'label',p.name,'kicker',p.kicker,
  'price',p.price_label,'price_label',p.price_label,'price_cents',p.price_cents,
  'summary',p.summary,'detail',p.summary,'included',p.included,'excluded',p.excluded,
  'next_step',p.next_step,'deadline',p.deadline,'how_to_use',p.how_to_use,
  'sort_order',p.sort_order,'active',p.active,'version',p.version,'updated_at',p.updated_at)
$$;
revoke all on function public.proxiti_plan_package_json(public.proxiti_plan_packages) from public,anon,authenticated;

create or replace function public.proxiti_grant_json(g public.proxiti_customer_plan_grants)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',g.id,'user_id',g.user_id,'plan_id',g.plan_id,
  'status',g.status,'source',g.source,'payment_status',g.payment_status,
  'payment_method',g.payment_method,'payment_reference',g.payment_reference,
  'amount_cents',g.amount_cents,'package_snapshot',g.package_snapshot,
  'starts_at',g.starts_at,'ends_at',g.ends_at,'created_at',g.created_at,'updated_at',g.updated_at)
$$;
revoke all on function public.proxiti_grant_json(public.proxiti_customer_plan_grants) from public,anon,authenticated;

-- Essencial concedido sincroniza assinatura/créditos legados; revogar encerra já.
create or replace function public.proxiti_sync_essencial_grant(p_user uuid,p_active boolean,p_ends timestamptz default null)
returns void language plpgsql security definer set search_path='' as $$
declare v_start timestamptz:=now();v_end timestamptz:=coalesce(p_ends,now()+interval '1 month');v_balance integer;
begin
 if p_active then
  insert into public.customer_subscriptions(user_id,status,current_period_start,current_period_end,cancel_at_period_end,cancelled_at,paused_at)
  values(p_user,'ativa',v_start,v_end,false,null,null)
  on conflict(user_id) do update set status='ativa',current_period_start=excluded.current_period_start,
   current_period_end=excluded.current_period_end,cancel_at_period_end=false,cancelled_at=null,paused_at=null,updated_at=now();
  insert into public.customer_credit_entries(user_id,kind,quantity,cycle_key,expires_at,description)
  values(p_user,'concessao-ciclo',4,'essencial-'||to_char(v_start,'YYYY-MM-DD'),v_end,'4 créditos do ciclo do Essencial.')
  on conflict do nothing;
 else
  update public.customer_subscriptions set status='cancelada',cancel_at_period_end=false,
   cancelled_at=now(),paused_at=null,updated_at=now() where user_id=p_user;
  select public.proxiti_credit_balance(p_user) into v_balance;
  if coalesce(v_balance,0)>0 then
   insert into public.customer_credit_entries(user_id,kind,quantity,description)
   values(p_user,'ajuste-registrado',-least(5,v_balance),'Créditos encerrados com a desativação do Essencial.');
  end if;
 end if;
end;$$;
revoke all on function public.proxiti_sync_essencial_grant(uuid,boolean,timestamptz) from public,anon,authenticated;

create or replace function public.proxiti_apply_plan_grant(
 p_user uuid,p_plan text,p_source text,p_payment_status text,p_payment_method text,
 p_payment_reference text,p_amount_cents integer,p_ends_at timestamptz,p_actor uuid)
returns public.proxiti_customer_plan_grants language plpgsql security definer set search_path='' as $$
declare pkg public.proxiti_plan_packages%rowtype;g public.proxiti_customer_plan_grants%rowtype;
begin
 select * into pkg from public.proxiti_plan_packages where id=p_plan and active;
 if not found then raise exception 'Plano indisponível';end if;
 if not exists(select 1 from public.customer_accounts where user_id=p_user and status='active') then
  raise exception 'Cliente não encontrado ou inativo';end if;
 select * into g from public.proxiti_customer_plan_grants
  where user_id=p_user and plan_id=p_plan and status in ('solicitada','ativa','pausada') for update;
 if found then
  update public.proxiti_customer_plan_grants set status='ativa',source=p_source,
   payment_status=p_payment_status,payment_method=p_payment_method,
   payment_reference=p_payment_reference,amount_cents=coalesce(p_amount_cents,pkg.price_cents),
   package_snapshot=public.proxiti_plan_package_json(pkg),starts_at=coalesce(starts_at,now()),
   ends_at=p_ends_at,granted_by=p_actor,updated_at=now() where id=g.id returning * into g;
 else
  insert into public.proxiti_customer_plan_grants
   (user_id,plan_id,status,source,payment_status,payment_method,payment_reference,
    amount_cents,package_snapshot,starts_at,ends_at,granted_by)
  values(p_user,p_plan,'ativa',p_source,p_payment_status,p_payment_method,p_payment_reference,
   coalesce(p_amount_cents,pkg.price_cents),public.proxiti_plan_package_json(pkg),now(),p_ends_at,p_actor)
  returning * into g;
 end if;
 if p_plan='essencial' then perform public.proxiti_sync_essencial_grant(p_user,true,p_ends_at);end if;
 insert into public.customer_notifications(user_id,kind,title,body)
 values(p_user,'credito',pkg.name||' liberado','O conteúdo do seu plano já está liberado na Minha PROXITI. Veja o guia e o próximo passo.');
 insert into public.customer_audit_log(user_id,action,detail)
 values(p_user,'plano-liberado',jsonb_build_object('plan_id',p_plan,'source',p_source,'payment_status',p_payment_status,'grant_id',g.id));
 return g;
end;$$;
revoke all on function public.proxiti_apply_plan_grant(uuid,text,text,text,text,text,integer,timestamptz,uuid) from public,anon,authenticated;

-- Estado do cliente: catálogo ordenado + somente concessões próprias.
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

-- Solicitar nunca ativa: cria somente pedido aguardando confirmação.
create or replace function public.proxiti_customer_request_plan(p_plan text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());pkg public.proxiti_plan_packages%rowtype;g public.proxiti_customer_plan_grants%rowtype;
begin
 if not public.proxiti_customer_verified() then raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 select * into pkg from public.proxiti_plan_packages where id=p_plan and active;
 if not found then raise exception 'Plano indisponível';end if;
 select * into g from public.proxiti_customer_plan_grants
  where user_id=v_uid and plan_id=p_plan and status in ('solicitada','ativa','pausada') for update;
 if not found then
  insert into public.proxiti_customer_plan_grants(user_id,plan_id,status,source,payment_status,amount_cents,package_snapshot)
  values(v_uid,p_plan,'solicitada','solicitacao_cliente','pendente',pkg.price_cents,public.proxiti_plan_package_json(pkg))
  returning * into g;
  insert into public.customer_audit_log(user_id,action,detail)
  values(v_uid,'plano-solicitado',jsonb_build_object('plan_id',p_plan,'grant_id',g.id));
 end if;
 return public.proxiti_customer_plan_state();
end;$$;
revoke all on function public.proxiti_customer_request_plan(text) from public,anon;
grant execute on function public.proxiti_customer_request_plan(text) to authenticated;

-- Autoativação antiga deixa de liberar plano; retomar pausado já concedido continua.
create or replace function public.proxiti_customer_activate_essencial()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());s public.customer_subscriptions%rowtype;
begin
 if not public.proxiti_customer_verified() then raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 select * into s from public.customer_subscriptions where user_id=v_uid for update;
 if found and s.status='pausada' and exists(select 1 from public.proxiti_customer_plan_grants
   where user_id=v_uid and plan_id='essencial' and status='pausada') then
  update public.customer_subscriptions set status='ativa',paused_at=null,updated_at=now() where user_id=v_uid;
  update public.proxiti_customer_plan_grants set status='ativa',updated_at=now()
   where user_id=v_uid and plan_id='essencial' and status='pausada';
  return public.proxiti_customer_plan_state();
 end if;
 raise exception 'Solicite o Essencial. Ele só ativa após confirmação da PROXITI ou pagamento confirmado.';
end;$$;
revoke all on function public.proxiti_customer_activate_essencial() from public,anon;
grant execute on function public.proxiti_customer_activate_essencial() to authenticated;

create or replace function public.proxiti_customer_pause_essencial()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());
begin
 if not public.proxiti_customer_verified() then raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 update public.customer_subscriptions set status='pausada',paused_at=now(),updated_at=now()
  where user_id=v_uid and status='ativa';
 if not found then raise exception 'Nenhum Essencial ativo para pausar';end if;
 update public.proxiti_customer_plan_grants set status='pausada',updated_at=now()
  where user_id=v_uid and plan_id='essencial' and status='ativa';
 return public.proxiti_customer_plan_state();
end;$$;
revoke all on function public.proxiti_customer_pause_essencial() from public,anon;
grant execute on function public.proxiti_customer_pause_essencial() to authenticated;

-- Desativar agora: sem deixar assinatura “atual” agendada na tela.
create or replace function public.proxiti_customer_deactivate_essencial()
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());
begin
 if not public.proxiti_customer_verified() then raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 update public.proxiti_customer_plan_grants set status='encerrada',ends_at=now(),updated_at=now()
  where user_id=v_uid and plan_id='essencial' and status in ('solicitada','ativa','pausada');
 perform public.proxiti_sync_essencial_grant(v_uid,false,null);
 insert into public.customer_notifications(user_id,kind,title,body)
 values(v_uid,'credito','Essencial desativado','A assinatura foi encerrada agora. Nenhum plano fica ativo sem nova solicitação e confirmação.');
 insert into public.customer_audit_log(user_id,action,detail)
 values(v_uid,'essencial-desativado','{"immediate":true}'::jsonb);
 return public.proxiti_customer_plan_state();
end;$$;
revoke all on function public.proxiti_customer_deactivate_essencial() from public,anon;
grant execute on function public.proxiti_customer_deactivate_essencial() to authenticated;
create or replace function public.proxiti_customer_cancel_essencial()
returns jsonb language plpgsql security definer set search_path='' as $$
begin return public.proxiti_customer_deactivate_essencial();end;$$;
revoke all on function public.proxiti_customer_cancel_essencial() from public,anon;
grant execute on function public.proxiti_customer_cancel_essencial() to authenticated;

-- Painel admin+MFA: usuários, pacotes, concessões e eventos.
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

create or replace function public.proxiti_admin_save_package(p_package jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_id text:=lower(btrim(coalesce(p_package->>'id','')));pkg public.proxiti_plan_packages%rowtype;
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 if v_id !~ '^[a-z0-9][a-z0-9_-]{1,60}$' then raise exception 'Identificador do pacote inválido';end if;
 if jsonb_typeof(coalesce(p_package->'included','[]'::jsonb))<>'array'
  or jsonb_typeof(coalesce(p_package->'excluded','[]'::jsonb))<>'array' then
  raise exception 'Serviços incluídos/não incluídos devem ser listas';end if;
 insert into public.proxiti_plan_packages(id,name,kicker,price_label,price_cents,summary,included,excluded,
  next_step,deadline,how_to_use,sort_order,active,updated_by)
 values(v_id,btrim(p_package->>'name'),coalesce(p_package->>'kicker',''),btrim(p_package->>'price_label'),
  (p_package->>'price_cents')::integer,coalesce(p_package->>'summary',''),
  coalesce(p_package->'included','[]'::jsonb),coalesce(p_package->'excluded','[]'::jsonb),
  coalesce(p_package->>'next_step',''),coalesce(p_package->>'deadline',''),
  coalesce(p_package->>'how_to_use',''),coalesce((p_package->>'sort_order')::integer,100),
  coalesce((p_package->>'active')::boolean,true),(select auth.uid()))
 on conflict(id) do update set name=excluded.name,kicker=excluded.kicker,price_label=excluded.price_label,
  price_cents=excluded.price_cents,summary=excluded.summary,included=excluded.included,excluded=excluded.excluded,
  next_step=excluded.next_step,deadline=excluded.deadline,how_to_use=excluded.how_to_use,
  sort_order=excluded.sort_order,active=excluded.active,version=public.proxiti_plan_packages.version+1,
  updated_by=(select auth.uid()),updated_at=now()
 returning * into pkg;
 insert into public.customer_audit_log(user_id,action,detail)
 values((select auth.uid()),'pacote-alterado',jsonb_build_object('plan_id',v_id,'version',pkg.version));
 return public.proxiti_admin_package_state();
end;$$;
revoke all on function public.proxiti_admin_save_package(jsonb) from public,anon;
grant execute on function public.proxiti_admin_save_package(jsonb) to authenticated;

create or replace function public.proxiti_admin_grant_plan(
 p_user uuid,p_plan text,p_payment_method text default 'pix',p_payment_reference text default null,
 p_amount_cents integer default null,p_ends_at timestamptz default null,p_payment_status text default 'confirmado')
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 if p_payment_status not in ('confirmado','sem_cobranca') then raise exception 'Confirme o pagamento ou registre sem cobrança';end if;
 perform public.proxiti_apply_plan_grant(p_user,p_plan,'manual',p_payment_status,p_payment_method,
  p_payment_reference,p_amount_cents,p_ends_at,(select auth.uid()));
 return public.proxiti_admin_package_state();
end;$$;
revoke all on function public.proxiti_admin_grant_plan(uuid,text,text,text,integer,timestamptz,text) from public,anon;
grant execute on function public.proxiti_admin_grant_plan(uuid,text,text,text,integer,timestamptz,text) to authenticated;

create or replace function public.proxiti_admin_set_grant_status(p_grant uuid,p_status text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare g public.proxiti_customer_plan_grants%rowtype;
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 if p_status not in ('ativa','pausada','cancelada','encerrada') then raise exception 'Situação inválida';end if;
 select * into g from public.proxiti_customer_plan_grants where id=p_grant for update;
 if not found then raise exception 'Concessão não encontrada';end if;
 update public.proxiti_customer_plan_grants set status=p_status,
  ends_at=case when p_status in ('cancelada','encerrada') then now() else ends_at end,updated_at=now()
  where id=p_grant returning * into g;
 if g.plan_id='essencial' then
  if p_status='ativa' then perform public.proxiti_sync_essencial_grant(g.user_id,true,g.ends_at);
  elsif p_status='pausada' then update public.customer_subscriptions set status='pausada',paused_at=now(),updated_at=now() where user_id=g.user_id;
  else perform public.proxiti_sync_essencial_grant(g.user_id,false,null);end if;
 end if;
 insert into public.customer_audit_log(user_id,action,detail)
 values(g.user_id,'plano-situacao-alterada',jsonb_build_object('grant_id',g.id,'plan_id',g.plan_id,'status',p_status,'actor',(select auth.uid())));
 return public.proxiti_admin_package_state();
end;$$;
revoke all on function public.proxiti_admin_set_grant_status(uuid,text) from public,anon;
grant execute on function public.proxiti_admin_set_grant_status(uuid,text) to authenticated;

create or replace function public.proxiti_admin_save_billing(p_provider text,p_automatic_enabled boolean,p_checkout_url text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.proxiti_is_admin() then raise exception 'Acesso administrativo com MFA necessário';end if;
 if p_automatic_enabled and (nullif(btrim(coalesce(p_provider,'')),'') is null
   or coalesce(p_checkout_url,'') !~ '^https://') then
  raise exception 'Pagamento automático exige provedor e URL HTTPS de checkout';end if;
 update public.proxiti_billing_settings set provider=nullif(btrim(coalesce(p_provider,'')),''),
  automatic_enabled=p_automatic_enabled,checkout_url=nullif(btrim(coalesce(p_checkout_url,'')),''),
  updated_by=(select auth.uid()),updated_at=now() where id=true;
 return public.proxiti_admin_package_state();
end;$$;
revoke all on function public.proxiti_admin_save_billing(text,boolean,text) from public,anon;
grant execute on function public.proxiti_admin_save_billing(text,boolean,text) to authenticated;

-- Webhook: somente service_role (Edge Function). Idempotente por provedor+id.
create or replace function public.proxiti_payment_webhook_apply(
 p_provider text,p_external_id text,p_user uuid,p_plan text,p_status text,
 p_amount_cents integer default null,p_payload jsonb default '{}'::jsonb,p_ends_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare e public.proxiti_payment_events%rowtype;g public.proxiti_customer_plan_grants%rowtype;
begin
 if p_status not in ('recebido','confirmado','recusado','estornado') then raise exception 'Situação de pagamento inválida';end if;
 insert into public.proxiti_payment_events(provider,external_id,user_id,plan_id,status,amount_cents,payload)
 values(p_provider,p_external_id,p_user,p_plan,p_status,p_amount_cents,coalesce(p_payload,'{}'::jsonb))
 on conflict(provider,external_id) do update set status=excluded.status,amount_cents=excluded.amount_cents,
  payload=excluded.payload,user_id=excluded.user_id,plan_id=excluded.plan_id
 returning * into e;
 if e.processed_at is not null and e.status=p_status then
  return jsonb_build_object('ok',true,'duplicate',true,'event_id',e.id,'grant_id',e.grant_id);end if;
 if p_status='confirmado' then
  g:=public.proxiti_apply_plan_grant(p_user,p_plan,'pagamento_automatico','confirmado','outro',
   p_provider||':'||p_external_id,p_amount_cents,p_ends_at,null);
  update public.proxiti_payment_events set grant_id=g.id,processed_at=now() where id=e.id;
 elsif p_status='estornado' then
  update public.proxiti_customer_plan_grants set status='encerrada',payment_status='estornado',ends_at=now(),updated_at=now()
   where user_id=p_user and plan_id=p_plan and status in ('ativa','pausada') returning * into g;
  if p_plan='essencial' then perform public.proxiti_sync_essencial_grant(p_user,false,null);end if;
  update public.proxiti_payment_events set grant_id=g.id,processed_at=now() where id=e.id;
 else
  update public.proxiti_payment_events set processed_at=now() where id=e.id;
 end if;
 return jsonb_build_object('ok',true,'duplicate',false,'event_id',e.id,'grant_id',g.id,'status',p_status);
end;$$;
revoke all on function public.proxiti_payment_webhook_apply(text,text,uuid,text,text,integer,jsonb,timestamptz)
 from public,anon,authenticated;
grant execute on function public.proxiti_payment_webhook_apply(text,text,uuid,text,text,integer,jsonb,timestamptz)
 to service_role;

-- Ordem de Humberto: desativar já a assinatura dele, sem cobrança.
do $$
declare v_user uuid;
begin
 select c.user_id into v_user from public.customer_accounts c join auth.users u on u.id=c.user_id
  where lower(u.email)='humberto.mennella@gmail.com' limit 1;
 if v_user is not null then
  update public.proxiti_customer_plan_grants set status='encerrada',ends_at=now(),updated_at=now()
   where user_id=v_user and plan_id='essencial' and status in ('solicitada','ativa','pausada');
  perform public.proxiti_sync_essencial_grant(v_user,false,null);
  insert into public.customer_audit_log(user_id,action,detail)
  values(v_user,'essencial-desativado','{"immediate":true,"source":"ordem-do-titular-v22"}'::jsonb);
 end if;
end;$$;

select
 to_regclass('public.proxiti_plan_packages') is not null as pacotes,
 to_regclass('public.proxiti_customer_plan_grants') is not null as concessoes,
 to_regclass('public.proxiti_payment_events') is not null as eventos_pagamento,
 (select count(*) from public.proxiti_plan_packages where active)=3 as tres_pacotes_ativos,
 to_regprocedure('public.proxiti_customer_request_plan(text)') is not null as solicitar_sem_ativar,
 to_regprocedure('public.proxiti_admin_grant_plan(uuid,text,text,text,integer,timestamptz,text)') is not null as liberar_manual,
 to_regprocedure('public.proxiti_payment_webhook_apply(text,text,uuid,text,text,integer,jsonb,timestamptz)') is not null as webhook,
 not exists(select 1 from public.customer_subscriptions s join auth.users u on u.id=s.user_id
   where lower(u.email)='humberto.mennella@gmail.com' and s.status in ('ativa','pausada')) as humberto_sem_assinatura_ativa;

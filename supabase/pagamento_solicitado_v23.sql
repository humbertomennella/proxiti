-- V23: faixa escolhida na solicitação (Organização 899/1499). Solicitar não ativa nem cobra.
create or replace function public.proxiti_customer_request_plan_amount(p_plan text,p_amount_cents integer default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid());pkg public.proxiti_plan_packages%rowtype;g public.proxiti_customer_plan_grants%rowtype;v_amount integer;
begin
 if not public.proxiti_customer_verified() then raise exception 'Confirme seu e-mail para usar Minha PROXITI';end if;
 select * into pkg from public.proxiti_plan_packages where id=p_plan and active;
 if not found then raise exception 'Plano indisponível';end if;
 v_amount:=coalesce(p_amount_cents,pkg.price_cents);
 if p_plan='organizacao' and v_amount not in (89900,149900) then
  raise exception 'Escolha a faixa da Organização: até 5 pessoas ou até 12 pessoas';end if;
 if p_plan<>'organizacao' and v_amount<>pkg.price_cents then
  raise exception 'Valor diferente do pacote oferecido';end if;
 select * into g from public.proxiti_customer_plan_grants
  where user_id=v_uid and plan_id=p_plan and status in ('solicitada','ativa','pausada') for update;
 if not found then
  insert into public.proxiti_customer_plan_grants(user_id,plan_id,status,source,payment_status,amount_cents,package_snapshot)
  values(v_uid,p_plan,'solicitada','solicitacao_cliente','pendente',v_amount,public.proxiti_plan_package_json(pkg))
  returning * into g;
  insert into public.customer_audit_log(user_id,action,detail)
  values(v_uid,'plano-solicitado',jsonb_build_object('plan_id',p_plan,'grant_id',g.id,'amount_cents',v_amount));
 elsif g.status='solicitada' then
  update public.proxiti_customer_plan_grants set amount_cents=v_amount,updated_at=now() where id=g.id;
 end if;
 return public.proxiti_customer_plan_state();
end;$$;
revoke all on function public.proxiti_customer_request_plan_amount(text,integer) from public,anon;
grant execute on function public.proxiti_customer_request_plan_amount(text,integer) to authenticated;
select to_regprocedure('public.proxiti_customer_request_plan_amount(text,integer)') is not null as solicitar_com_faixa_sem_ativar;

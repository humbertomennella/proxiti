/* Lote operacional Minha PROXITI (2026-12-25): lógica pura e testável de
   créditos Essencial, avisos do portal, registro de aceite e confirmação
   forte de exclusão. Sem cobrança, sem dado inventado: saldo só existe a
   partir de lançamentos reais (ledger) ou de plano registrado. */
(function(global){
"use strict";
const ESSENCIAL=Object.freeze({monthlyCredits:4,carryOver:1,cap:5,
 warnDaysBeforeExpiry:7,remoteMinutes:30,priceCents:39900});
const DAY=86400000;
function creditBalance(entries,now){
 const at=now?new Date(now).getTime():Date.now();
 let balance=0,nextExpiry=null,expiringSoon=0;
 for(const e of entries||[]){
  const qty=Number(e.quantity)||0;
  const expires=e.expires_at?new Date(e.expires_at).getTime():null;
  if(expires!==null&&expires<=at)continue;
  balance+=qty;
  if(qty>0&&expires!==null){
   if(nextExpiry===null||expires<nextExpiry)nextExpiry=expires;
   if(expires-at<=ESSENCIAL.warnDaysBeforeExpiry*DAY)expiringSoon+=qty;
  }
 }
 balance=Math.max(0,Math.min(ESSENCIAL.cap,balance));
 return{balance,cap:ESSENCIAL.cap,
  nextExpiry:nextExpiry?new Date(nextExpiry).toISOString():null,
  expiringSoon:Math.min(expiringSoon,balance),
  warn:expiringSoon>0};
}
function nextCycleGrant(previousBalance){
 const carry=Math.min(ESSENCIAL.carryOver,Math.max(0,Number(previousBalance)||0));
 return Math.min(ESSENCIAL.cap,ESSENCIAL.monthlyCredits+carry);
}
function consumeCredit(entries,now){
 const state=creditBalance(entries,now);
 if(state.balance<1)return{ok:false,reason:"sem-credito",balance:0};
 return{ok:true,balance:state.balance-1,
  entry:{kind:"uso-remoto-simples",quantity:-1,
   created_at:new Date(now||Date.now()).toISOString()}};
}
function deriveNotifications(input){
 const out=[],tickets=(input&&input.tickets)||[],quotes=(input&&input.quotes)||[];
 for(const t of tickets){
  if(t.status==="waiting_customer")out.push({id:"ticket-waiting-"+t.id,
   kind:"chamado",ticketId:t.id,
   title:"O chamado #"+t.reference+" aguarda você",
   body:"Sua resposta é o próximo passo deste atendimento."});
  if(t.due_at&&!["closed","resolved"].includes(t.status)){
   const days=(new Date(t.due_at).getTime()-Date.now())/DAY;
   if(days<=1)out.push({id:"ticket-due-"+t.id,kind:"prazo",ticketId:t.id,
    title:"Prazo próximo no chamado #"+t.reference,
    body:days<0?"O prazo registrado venceu; a PROXITI deve atualizar a previsão.":
     "O prazo registrado vence em até 24 horas."});
  }
 }
 for(const q of quotes){
  if(q.status==="issued")out.push({id:"quote-issued-"+q.id,kind:"proposta",
   ticketId:q.ticket_id||null,title:"Proposta #"+q.reference+" aguardando sua decisão",
   body:"Leia escopo, preço e condições antes de aceitar ou recusar."});
  if(q.status==="accepted")out.push({id:"quote-accepted-"+q.id,kind:"proposta",
   ticketId:q.ticket_id||null,title:"Proposta #"+q.reference+" aceita e registrada",
   body:"O aceite ficou registrado com data, valor e responsável."});
 }
 return out;
}
function acceptanceRecord(quote,account){
 if(!quote||quote.status!=="accepted")return null;
 return{reference:quote.reference,totalCents:quote.total_cents,
  acceptedAt:quote.accepted_at||null,
  responsible:(account&&account.display_name)||"Titular da conta",
  immutable:true};
}
function deletionConfirmed(typed,target){
 return typeof typed==="string"&&
  typed.trim().toLocaleUpperCase("pt-BR")==="EXCLUIR"&&
  ["conta","chamado","equipamento"].includes(target);
}
const PLANS=Object.freeze([
 {id:"diagnostico",label:"Diagnóstico",name:"Diagnóstico",kicker:"PARA ENTENDER",price:"R$ 149",price_label:"R$ 149",price_cents:14900,sort_order:10,
  detail:"Primeiro passo para saber o que está bagunçado e o que resolver primeiro.",
  included:["Levantamento guiado de contas, acessos, arquivos, backup, responsáveis e vencimentos","Relatório com problemas em ordem de prioridade","Lista clara do que resolver primeiro","Valor abatido da Organização se contratar em até 15 dias"],
  excluded:["Não executa a organização completa","Não inclui visita, peça, licença ou atendimento avulso fora do escopo confirmado"],
  next_step:"Solicite o Diagnóstico. A PROXITI confirma escopo e pagamento antes de começar; depois você envia as informações pedidas, sem senhas.",
  deadline:"Relatório em até 2 dias úteis após o material completo.",
  how_to_use:"Depois da liberação, acompanhe aqui o guia, o próximo passo e o relatório quando estiver pronto. São cerca de 30–45 minutos do seu lado."},
 {id:"essencial",label:"Essencial",name:"Essencial",kicker:"PARA MANTER EM ORDEM",price:"R$ 399/mês",price_label:"R$ 399/mês",price_cents:39900,sort_order:20,
  detail:"Para manter tudo em ordem depois de organizado, com revisão mensal e atendimentos remotos simples incluídos.",
  included:["Revisão mensal de 45–60 minutos","Relatório de 1 página em até 2 dias úteis","4 créditos mensais de atendimento remoto simples de até 30 min","1 crédito não usado acumula para o mês seguinte, teto de 5","Aviso 7 dias antes de crédito expirar","IA de primeira leitura e orientação simples a qualquer hora","Sem fidelidade"],
  excluded:["Visita presencial não é crédito e é cobrada à parte","Peças, licenças e serviços além dos créditos exigem preço e teto aprovados antes"],
  next_step:"Solicite o Essencial. Ele só fica ativo depois da confirmação da PROXITI ou do pagamento automático confirmado.",
  deadline:"Ciclo mensal a partir da ativação confirmada.",
  how_to_use:"Abra um chamado simples e use 1 crédito por atendimento remoto de até 30 min. O saldo e o extrato ficam nesta página."},
 {id:"organizacao",label:"Organização em 14 dias",name:"Organização em 14 dias",kicker:"PARA ORGANIZAR",price:"R$ 899 até 5 pessoas · R$ 1.499 até 12",price_label:"R$ 899 até 5 pessoas · R$ 1.499 até 12",price_cents:89900,sort_order:30,
  detail:"A PROXITI arruma contas, arquivos, acessos e backup. Você só aprova e confere.",
  included:["Organização de contas, acessos, arquivos, backup, responsáveis e vencimentos","Execução dos itens técnicos aprovados","Acompanhamento e registro das decisões","Teste de backup combinado","Entrega organizada para manter depois"],
  excluded:["Não inclui peça, licença ou serviço fora do escopo aprovado","Formatação com dados só com backup confirmado e autorização registrada"],
  next_step:"Solicite a Organização. A PROXITI confirma tamanho da equipe, escopo, preço final e agenda antes de começar.",
  deadline:"14 dias corridos depois que contrato, responsável, agenda, lista inicial, acessos mínimos sem senha e janela de teste de backup estiverem prontos.",
  how_to_use:"Você aprova e confere em cerca de 1–2 horas distribuídas nos 14 dias. O conteúdo liberado e o próximo passo ficam nesta página."}]);
function subscriptionLabel(sub){
 if(!sub)return "Sem plano mensal ativo";
 if(sub.status==="pausada")return "Essencial pausado";
 if(sub.status==="cancelada")return "Essencial cancelado";
 if(sub.cancel_at_period_end)return "Essencial ativo até o fim do ciclo";
 return "Essencial ativo";}
const CREDIT_KINDS={"concessao-ciclo":"Créditos do ciclo",acumulo:"Crédito acumulado",
 "uso-remoto-simples":"Remoto simples concluído",expiracao:"Crédito expirado",
 "ajuste-registrado":"Ajuste registrado"};
function statementLine(entry){
 const qty=Number(entry&&entry.quantity)||0;
 return{label:(entry&&entry.description)||CREDIT_KINDS[entry&&entry.kind]||"Lançamento de crédito",
  quantity:qty,sign:qty>0?"+"+qty:String(qty),
  createdAt:(entry&&entry.created_at)||null,
  expiresAt:(entry&&entry.expires_at)||null};}
const api={ESSENCIAL,PLANS,creditBalance,nextCycleGrant,consumeCredit,
 deriveNotifications,acceptanceRecord,deletionConfirmed,
 subscriptionLabel,statementLine};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
global.PROXITI_OPERACAO=api;
})(typeof window!=="undefined"?window:globalThis);

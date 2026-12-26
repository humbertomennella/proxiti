(()=>{
"use strict";
const el=id=>document.getElementById(id),cfg=window.PROXITI_SUPPORT;
const safe=(x,n=300)=>String(x??"").slice(0,n);
const make=(tag,value,cls)=>{const n=document.createElement(tag);
 if(value!==undefined&&value!==null)n.textContent=String(value);
 if(cls)n.className=cls;return n;};
const statuses={new:"Registrado",triage:"Em análise",in_progress:"Em atendimento",
 waiting_customer:"Aguardando você",resolved:"Resolvido",closed:"Encerrado",
 pending:"Aguardando confirmação",reviewed:"Em análise",declined:"Não confirmado",
 cancelled:"Cancelado",issued:"Aguardando sua resposta",accepted:"Aceito"};
const fmt=value=>value?new Date(value).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}):"A confirmar";
const money=value=>Number.isSafeInteger(Number(value))&&Number(value)>=0?
 new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(value)/100):"Valor não informado";
const read=async promise=>{const {data,error}=await promise;if(error)throw error;return data;};
const validCustomerPassword=value=>typeof value==="string"&&value.length>=10&&value.length<=72&&
 /\p{L}/u.test(value)&&/[0-9]/.test(value)&&/[^\p{L}\p{N}\s]/u.test(value);
function updatePasswordHints(){
 const value=el("customer-signup-password").value;
 const checks={
  length:value.length>=10&&value.length<=72,
  letter:/\p{L}/u.test(value),
  number:/[0-9]/.test(value),
  symbol:/[^\p{L}\p{N}\s]/u.test(value),
  case:/\p{Lu}/u.test(value)&&/\p{Ll}/u.test(value)
 };
 for(const node of el("customer-password-rules").querySelectorAll("[data-password-rule]")){
  const met=checks[node.dataset.passwordRule]===true;
  node.classList.toggle("is-met",met);
  node.setAttribute("aria-label",node.textContent.trim()+": "+(met?"atendido":"pendente"));
 }
}
const err=error=>safe(error?.message||"Não foi possível concluir a operação.",220);
/* Privacidade e confirmação de e-mail (etapa 3): o cadastro envia o aceite
   com data/hora e a versão da política para o servidor gravar (LGPD). Se o
   servidor antigo recusar os campos novos, o cadastro tenta uma vez sem
   eles — o aceite marcado (privacy_accepted) continua obrigatório.
   Confirmação de e-mail: o cliente aceita os dois mundos. Com sessão,
   entra direto; sem sessão (confirmação pendente), orienta a clicar no
   link enviado e oferece reenvio, sem travar quem já tinha conta. */
const PRIVACY_POLICY_VERSION="2026-12-23";
/* Pagamento após o aceite (etapa 7): sem provedor de pagamento contratado e sem
   confirmação automática. O cliente paga por Pix fora do site, declara
   aqui ("Já paguei") e a declaração entra na conversa do chamado para o
   a PROXITI conferir no banco. A chave Pix NÃO está no repo e não
   pode ser inventada: ela só aparece no portal se a PROXITI preencher
   PIX_CONFIG abaixo — este é o ÚNICO ponto de configuração. Vazio =
   o portal diz que a chave é enviada pelo WhatsApp após o aceite.
   Nunca coloque aqui chave de exemplo/placeholder que pareça real. */
const PIX_CONFIG=Object.freeze({key:"",receiver:""});
/* WhatsApp público único da PROXITI: (41) 8823-5598. */
const PROXITI_WHATSAPP="554188235598";
const proxitiWhatsappLink=text=>"https://wa.me/"+PROXITI_WHATSAPP+(text?"?text="+encodeURIComponent(text):"");
const normalizeWhatsappLinks=root=>{for(const a of (root||document).querySelectorAll?.('a[href*="wa.me/"]')||[]){try{const u=new URL(a.href);if(u.hostname==="wa.me"&&u.pathname!=="/"+PROXITI_WHATSAPP){u.pathname="/"+PROXITI_WHATSAPP;a.href=u.toString();}}catch{}}};
normalizeWhatsappLinks(document);
new MutationObserver(()=>normalizeWhatsappLinks(document)).observe(document.documentElement,{childList:true,subtree:true});
const PAYMENT_MARKER=/\[pagamento-declarado:([A-Za-z0-9-]+):(\d+):(primeira|segunda|unica|mensalidade)\]/g;
let conversationMessages=[],currentQuotes=null,planState=null;
/* Lote 3 cliente/painel (2026-12-22): próximo passo com dono e data,
   status "aguardando você / aguardando PROXITI" desde quando, etapa da
   jornada com preço, status derivado da conversa (chamado antigo ainda
   "Novo" no servidor com resposta não mostra "Novo" cru) e lista do que
   falta para as informações ficarem completas. Tudo derivado do que o
   portal já carrega (dashboard + conversa + propostas do chamado);
   nenhum dado inventado. Dias úteis = segunda a sexta; feriado pode
   empurrar a previsão, e o texto diz isso onde a data aparece. */
/* IDs internos legados (triagem/raiox/casa) são preservados para não
   quebrar chamados e propostas antigos; os rótulos públicos são os da
   oferta de consultoria e suporte aprovada em 23/12/2026. */
const STAGES={
 triagem:{id:"triagem",label:"Primeira conversa gratuita",price:"sem custo",slaDays:1,
  deliverable:"resposta sobre o encaixe da empresa"},
 duvida:{id:"duvida",label:"Suporte técnico",price:"sem custo",slaDays:1,
  deliverable:"resposta à sua dúvida"},
 outro:{id:"outro",label:"Outro pedido (começa pela primeira conversa)",price:"sem custo até a proposta",slaDays:1,
  deliverable:"primeira resposta e verificação de encaixe"},
 raiox:{id:"raiox",label:"Diagnóstico de organização",price:"R$ 149",slaDays:2,
  deliverable:"relatório com os problemas em ordem de prioridade"},
 implantacao:{id:"implantacao",label:"Organização em 14 dias",price:"R$ 899 até 5 pessoas · R$ 1.499 até 12",slaDays:10,
  deliverable:"organização em 14 dias e relatório final"},
 acompanhamento:{id:"acompanhamento",label:"Plano mensal Essencial",price:"R$ 399/mês",slaDays:1,
  deliverable:"revisão mensal com relatório e atendimento 24h, todos os dias"},
 casa:{id:"casa",label:"Serviço avulso registrado",price:"conforme proposta",slaDays:1,
  deliverable:"resposta do serviço registrado na proposta"}
};
const CONFIRMATION_LEVELS={
 agora:{label:"Agora",forecast:"confirmação humana em até 2 horas, das 7h às 23h, todos os dias; de madrugada, até 9h; feriados e fins de semana, até as 12h"},
 hoje:{label:"Hoje",forecast:"confirmação humana em até 4 horas, das 7h às 23h, todos os dias; de madrugada, até 11h quando a empresa não estiver parada"},
 pode_esperar:{label:"Pode esperar",forecast:"confirmação humana em até 4 horas úteis, de segunda a sexta, das 9h às 18h"}
};
const REQUEST_TYPES={
 triagem:{label:"Primeira conversa gratuita",stage:"triagem",
  forecast:"IA 24h na primeira leitura; confirmação humana pelo nível escolhido acima"},
 duvida:{label:"Suporte técnico",stage:"duvida",
  forecast:"IA 24h na primeira leitura; confirmação humana pelo nível escolhido acima"},
 diagnostico:{label:"Diagnóstico de organização (R$ 149)",stage:"raiox",
  forecast:"solicitação registrada na hora; a PROXITI confirma escopo e próximo passo antes de qualquer cobrança"},
 organizacao:{label:"Organização em 14 dias (R$ 899 até 5 pessoas · R$ 1.499 até 12)",stage:"implantacao",
  forecast:"solicitação registrada na hora; a PROXITI confirma pessoas, escopo e próximo passo antes de qualquer cobrança"},
 acompanhamento:{label:"Essencial mensal contratado (R$ 399/mês)",stage:"acompanhamento",
  forecast:"IA 24h na primeira leitura; confirmação humana pelo nível escolhido acima"},
 outro:{label:"Outro",stage:"outro",
  forecast:"IA 24h na primeira leitura; confirmação humana pelo nível escolhido acima"}
};
const DEVICE_TYPES={notebook:"Notebook",desktop:"Desktop / computador de mesa",
 router:"Roteador",network:"Equipamento de rede",printer:"Impressora",
 phone:"Celular",other:"Outro"};
const fmtDay=value=>value?new Date(value).toLocaleDateString("pt-BR",
 {day:"2-digit",month:"2-digit",year:"numeric"}):"data a confirmar";
function addBusinessDays(value,days){
 const date=new Date(value);if(Number.isNaN(date.getTime()))return null;
 let left=days;
 while(left>0){date.setDate(date.getDate()+1);
  if(date.getDay()!==0&&date.getDay()!==6)left--;}
 return date;
}
const ticketSummaries=new Map();
function summaryOf(t){
 const cached=ticketSummaries.get(t.id);
 if(cached)return cached;
 if(activeTicket===t.id&&(conversationMessages.length||currentQuotes))
  return {messages:conversationMessages,quotes:currentQuotes||[]};
 return null;
}
function stageFromText(text){
 const value=String(text||"").toLowerCase();
 if(/implanta[cç][aã]o|organiza[cç][aã]o em 14 dias/.test(value))return "implantacao";
 if(/tipo:\s*acompanhamento|acompanhamento mensal/.test(value))return "acompanhamento";
 if(/tipo:\s*d[uú]vida/.test(value))return "duvida";
 if(/tipo:\s*outro/.test(value))return "outro";
 if(/diagn[oó]stico de (continuidade|organiza[cç][aã]o)|raio[-\s]?x/.test(value))return "raiox";
 if(/casa organizada/.test(value))return "casa";
 if(/qualifica[cç][aã]o|tipo:\s*triagem|triagem gratuita/.test(value))return "triagem";
 return "";
}
function stageOf(t,quotes){
 const relevant=(quotes||[]).filter(q=>["issued","accepted"].includes(q.status))
  .sort((a,b)=>(b.reference||0)-(a.reference||0))[0];
 if(relevant){
  const kind=quoteKind(relevant);
  if(kind==="split")return STAGES.raiox;
  if(kind==="monthly")return STAGES.acompanhamento;
  if(kind==="single")return STAGES.casa;
 }
 return STAGES[stageFromText((t.subject||"")+" "+(t.description||""))||"triagem"];
}
function ticketState(t){
 const summary=summaryOf(t),messages=summary?.messages||null,
  quotes=summary?.quotes||null,stage=stageOf(t,quotes||[]);
 const staff=(messages||[]).filter(m=>m.sender_kind!=="customer"),
  mine=(messages||[]).filter(m=>m.sender_kind==="customer");
 const lastStaff=staff.at(-1)||null,lastMine=mine.at(-1)||null,
  lastAny=(messages||[]).at(-1)||null;
 const done=["resolved","closed"].includes(t.status);
 const issued=(quotes||[]).filter(q=>q.status==="issued"&&
   !(q.valid_until&&q.valid_until<new Date().toISOString().slice(0,10)))
  .sort((a,b)=>(b.reference||0)-(a.reference||0))[0]||null;
 const accepted=(quotes||[]).filter(q=>q.status==="accepted")
  .sort((a,b)=>(b.reference||0)-(a.reference||0))[0]||null;
 /* Derivado da conversa: se já houve resposta, "Novo" cru não aparece.
    Última palavra da PROXITI = aguardando você; sua = aguardando PROXITI. */
 const acceptedPending=accepted?quoteInstallments(accepted)
  .filter(entry=>!declaredParts(accepted,messages||[]).has(entry.part)):[];
 let waiting="proxiti",derived=false;
 if(done)waiting="done";
 else if(issued||acceptedPending.length)waiting="customer";
 else if(t.status==="waiting_customer")waiting="customer";
 else if(messages&&lastAny){
  const fromConversation=lastAny.sender_kind==="customer"?"proxiti":"customer";
  if(t.status==="new"||fromConversation!==waiting){waiting=fromConversation;derived=true;}
 }
 const since=waiting==="customer"?(lastStaff?.created_at||t.updated_at||t.created_at):
  waiting==="proxiti"?(lastMine?.created_at||t.created_at):
  (lastAny?.created_at||t.updated_at||t.created_at);
 const sinceBasis=waiting==="customer"&&lastStaff?"última mensagem da PROXITI":
  waiting==="proxiti"&&lastMine?"sua última mensagem":
  done&&lastAny?"última mensagem da conversa":"abertura do chamado";
 const assigned="PROXITI";
 const owner=waiting==="customer"?"você":waiting==="done"?"ninguém":assigned;
 const label=done?(statuses[t.status]||"Encerrado"):
  waiting==="customer"?"Aguardando você":"Aguardando PROXITI";
 let nextAction,dueLabel;
 if(done){
  nextAction=t.status==="resolved"?
   "nenhuma ação pendente — se algo voltar, abra um novo chamado; a avaliação libera em Atendimento e avaliação":
   "nenhuma ação pendente — histórico guardado aqui";
  dueLabel="sem prazo";
 }else if(issued){
  nextAction="aceitar ou recusar a proposta #"+issued.reference+" ("+stage.label+
   ", "+money(issued.total_cents)+") na proposta abaixo";
  dueLabel=issued.valid_until?"até "+fmtDay(issued.valid_until+"T12:00:00")+
   " (validade da proposta)":"validade da proposta a confirmar na proposta abaixo";
 }else if(acceptedPending.length){
  nextAction="pagar "+money(acceptedPending[0].cents)+" ("+
   acceptedPending[0].label.split(" — ")[0].toLowerCase()+
   ") e tocar em “Já paguei” na proposta abaixo";
  dueLabel="sem prazo seu; após a sua declaração e a conferência no banco, o prazo de "+stage.deliverable+" conta das informações completas";
 }else if(waiting==="customer"){
  nextAction="responder à mensagem da PROXITI neste chamado"+
   (["triagem","raiox","implantacao","casa"].includes(stage.id)?
    " e enviar a evidência pedida, se houver (print/foto sem senha)":"");
  dueLabel="sem prazo seu; depois da sua resposta, a PROXITI confirma pelo nível do caso e registra o próximo prazo aqui";
 }else{
  nextAction=(t.status==="new"&&!staff.length?"primeira análise do chamado e ":
   staff.length?"analisar sua resposta e entregar ":"entregar ")+stage.deliverable;
  if(["raiox","implantacao"].includes(stage.id)){
   const due=addBusinessDays(since,stage.slaDays);
   const overdue=due&&due<new Date(new Date().toDateString());
   dueLabel="previsão de entrega até "+fmtDay(due)+" ("+stage.slaDays+
    " dias úteis desde "+fmtDay(since)+", seg–sex)"+
    (overdue?" — previsão vencida; a PROXITI deve registrar uma nova confirmação aqui, sem você precisar repetir o caso":"");
  }else{
   dueLabel="IA 24h já fez a primeira leitura; confirmação humana pelo nível do caso — Agora até 2 horas (7h–23h; madrugada até 9h; feriados/fins de semana até 12h), Hoje até 4 horas (7h–23h; madrugada até 11h) ou Pode esperar até 4 horas úteis (seg–sex, 9h–18h). Confirmação não é resolução";
  }
 }
 const missing=[];
 if(!done){
  if(issued)missing.push("seu aceite ou recusa da proposta #"+issued.reference+
   (issued.valid_until?" até "+fmtDay(issued.valid_until+"T12:00:00"):"")+" (dono: você)");
  if(accepted){
   const pending=acceptedPending;
   if(pending.length)missing.push("pagamento de "+money(pending[0].cents)+
    " ("+pending[0].label.split(" — ")[0].toLowerCase()+
    ") e tocar em “Já paguei” (dono: você); depois, conferência no banco (dono: PROXITI)");
   else missing.push("conferência do pagamento declarado no banco (dono: PROXITI)");
  }
  if(waiting==="customer"&&!issued&&!acceptedPending.length)
   missing.push("sua resposta à mensagem de "+fmtDay(since)+" (dono: você)");
  const hasEvidence=(messages||[]).some(m=>m.sender_kind==="customer"&&
   /\[evidencia:/i.test(String(m.body||"")));
  if(["triagem","raiox","implantacao","casa"].includes(stage.id)&&messages&&!hasEvidence&&!accepted&&!issued)
   missing.push("evidência para conferir: print ou foto sem senha, código ou dado pessoal — ou responda dizendo que não tem (dono: você)");
  if(waiting==="proxiti")
   missing.push("análise e resposta da PROXITI (dono: PROXITI) — "+dueLabel);
  if(waiting==="customer"&&!missing.length)
   missing.push("sua resposta neste chamado (dono: você)");
 }
 const reading=done?
  "Atendimento "+(t.status==="resolved"?"resolvido":"encerrado")+
   ". O histórico continua aqui; avaliação só agora, nunca durante.":
  t.status==="new"&&staff.length?
   "Este chamado já tem resposta da PROXITI, em "+
   fmt(lastStaff.created_at)+": o status acima é lido da conversa — "+
   (waiting==="customer"?"aguardando a sua parte, listada abaixo.":
    "aguardando a PROXITI, com a previsão acima."):
  waiting==="customer"?
   "PROXITI respondeu em "+fmt(since)+
   ". O chamado só avança com a sua parte, listada abaixo.":
  staff.length?
   "Você respondeu em "+fmt(since)+". Falta a análise da PROXITI; nada seu pendente além do listado abaixo.":
   "Chamado registrado em "+fmt(t.created_at)+", ainda sem primeira resposta. "+
   "Dono do próximo passo: PROXITI, com a previsão acima.";
 return {stage,waiting,derived,label,owner,since,sinceBasis,nextAction,
  dueLabel,missing,reading,issued,accepted,hasSummary:!!summary};
}
function journeyLine(state){
 return "Etapa atual: "+state.stage.label+" · "+state.stage.price+
  ". Próxima ação: "+state.nextAction+" — dono: "+state.owner+", "+state.dueLabel+".";
}
function stateLines(t,compact=false){
 const state=ticketState(t),box=make("div",undefined,"customer-state-lines");
 box.append(make("small",state.label+" desde "+fmt(state.since)+
  " ("+state.sinceBasis+").","customer-state-waiting"));
 box.append(make("small",journeyLine(state),"customer-state-journey"));
 if(!compact&&state.missing.length)
  box.append(make("small","O que falta: "+state.missing.join("; ")+".",
   "customer-state-missing"));
 return {state,box};
}
async function enrichOpenTickets(){
 if(!authenticated())return;
 const uid=user.id,id=refreshId;
 const open=[...openTickets()].sort((a,b)=>
   (ticketState(a).waiting==="customer"?0:1)-(ticketState(b).waiting==="customer"?0:1)||
   (Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0)).slice(0,8);
 if(!open.length)return;
 await Promise.all(open.map(async t=>{
  try{
   const [conversation,quotes]=await Promise.all([
    api("account_conversation",{ticket_id:t.id}),
    api("account_quotes",{ticket_id:t.id}).catch(()=>({quotes:[]}))]);
   if(uid!==user?.id||id!==refreshId)return;
   ticketSummaries.set(t.id,{messages:conversation.messages||[],
    quotes:quotes.quotes||[]});
   const serverTicket=conversation.ticket;
   if(serverTicket?.status&&serverTicket.status!=="new")t.status=serverTicket.status;
  }catch{/* sem conversa carregada, o cartão usa status e abertura */}
 }));
 if(uid===user?.id&&id===refreshId&&authenticated())render();
}

function quoteKind(q){
 const text=(q.items||[]).map(entry=>(entry.title||"")+" "+(entry.scope||""))
  .join(" ").toLowerCase();
 if(/implanta[cç][aã]o/.test(text))return "generic";
 if(/diagn[oó]stico|raio[-\s]?x/.test(text))return "split";
 if(/acompanhamento|mensal/.test(text))return "monthly";
 if(/casa organizada/.test(text))return "single";
 return "generic";
}
function quoteInstallments(q){
 const total=Number(q.total_cents),kind=quoteKind(q);
 if(kind==="split"){
  const first=Math.round(total/2);
  return [
   {part:"primeira",label:"Primeira metade (50%) — para começar",cents:first},
   {part:"segunda",label:"Segunda metade (50%) — só na entrega do relatório",
    cents:total-first}];
 }
 if(kind==="monthly")return [{part:"mensalidade",
  label:"Primeira mensalidade — as seguintes, como combinar",cents:total}];
 if(kind==="single")return [{part:"unica",
  label:"Pagamento único — para começar",cents:total}];
 return [{part:"unica",
  label:"Pagamento da proposta — condições como combinadas nela",cents:total}];
}
function declaredParts(q,messages=conversationMessages){
 const found=new Set();
 for(const m of messages){
  if(m.sender_kind!=="customer")continue;
  PAYMENT_MARKER.lastIndex=0;
  for(const match of String(m.body||"").matchAll(PAYMENT_MARKER))
   if(match[1]===String(q.reference))found.add(match[3]);
 }
 return found;
}
function paymentWhatsappLink(q,installment){
 const ticket=tickets().find(t=>t.id===activeTicket);
 const text="Olá, aceitei a proposta #"+q.reference+
  (ticket?" do chamado #"+ticket.reference:"")+" na Minha PROXITI ("+
  installment.label.split(" — ")[0].toLowerCase()+": "+money(installment.cents)+
  "). Pode me enviar a chave Pix para pagar?";
 return proxitiWhatsappLink(text);
}
async function declarePayment(q,installment){
 if(!authenticated()||!activeTicket||busy)return;
 if(!window.confirm("Declarar o pagamento de "+money(installment.cents)+
  " ("+installment.label.split(" — ")[0].toLowerCase()+") da proposta #"+
  q.reference+"? A declaração entra na conversa deste chamado para o "+
  "a PROXITI conferir no banco — não é confirmação automática."))return;
 const ticket=activeTicket;
 setBusy(true);
 try{
  await api("account_reply",{ticket_id:ticket,message:
   "Pagamento declarado — proposta #"+q.reference+": paguei "+
   money(installment.cents)+" ("+
   installment.label.split(" — ")[0].toLowerCase()+") via Pix. "+
   "Aguardando a conferência da PROXITI no banco; esta declaração "+
   "não é confirmação automática.\n[pagamento-declarado:"+q.reference+":"+
   installment.cents+":"+installment.part+"]"});
  if(activeTicket===ticket){
   quotesAt.delete(ticket);
   await Promise.all([loadConversation(),loadQuotes(true)]);
  }
  notify("Pagamento declarado e registrado na conversa. Aguardando conferência da PROXITI no banco.");
 }catch(e){notify(err(e),true);}
 finally{setBusy(false);}
}
function paymentPanel(q){
 const kind=quoteKind(q),installments=quoteInstallments(q),
  declared=declaredParts(q);
 const panel=make("section",undefined,"customer-payment");
 panel.append(make("h3","Pagamento após o aceite"));
 const pending=installments.filter(entry=>!declared.has(entry.part));
 panel.append(badge(pending.length===installments.length?
   "Aguardando pagamento":
   pending.length?"Pagamento declarado, aguardando conferência":
   "Pagamento declarado, aguardando conferência",
  pending.length<installments.length));
 const list=make("ul",undefined,"customer-payment-parts");
 for(const entry of installments){
  const line=make("li");
  line.append(make("strong",entry.label),
   make("span",money(entry.cents)));
  if(declared.has(entry.part))
   line.append(make("small",
    "Declarado por você nesta conversa — aguardando conferência da PROXITI no banco."));
  else{
   const actions=make("div",undefined,"record-actions");
   actions.append(button(entry.part==="segunda"?"Já paguei a segunda metade":
     entry.part==="primeira"?"Já paguei a primeira metade":
     entry.part==="mensalidade"?"Já paguei a primeira mensalidade":"Já paguei",
    ()=>void declarePayment(q,entry),"primary"));
   line.append(actions);
  }
  list.append(line);
 }
 panel.append(list);
 const due=pending[0]||installments[0];
 if(PIX_CONFIG.key){
  const box=make("div",undefined,"customer-payment-pix");
  box.append(make("strong","Chave Pix — copiar e colar no seu banco"));
  const row=make("div",undefined,"customer-payment-key");
  const input=make("input");input.value=PIX_CONFIG.key;input.readOnly=true;
  input.setAttribute("aria-label","Chave Pix da PROXITI");
  const copy=button("Copiar chave",async()=>{
   try{await navigator.clipboard.writeText(PIX_CONFIG.key);
    notify("Chave Pix copiada. Confira o nome do recebedor e o valor antes de confirmar no banco.");}
   catch{input.select();notify("Selecione e copie a chave Pix acima.");}
  });
  row.append(input,copy);box.append(row);
  box.append(make("p",(PIX_CONFIG.receiver?
    "Recebedor: "+PIX_CONFIG.receiver+". ":"")+
   "Confira o nome do recebedor e o valor de "+money(due.cents)+
   " antes de confirmar. A PROXITI nunca pede pagamento por outro número ou link."));
  panel.append(box);
 }else{
  panel.append(make("p",
   "A chave Pix é enviada pelo WhatsApp após o aceite — ela não fica publicada no site. "+
   "Chame no botão abaixo: a mensagem já cita o chamado, a proposta e o valor."));
 }
 const actions=make("div",undefined,"record-actions");
 const whatsapp=make("a",PIX_CONFIG.key?"Falar no WhatsApp (41) 8823-5598":
  "Pedir a chave Pix no WhatsApp (41) 8823-5598","secondary customer-link");
 whatsapp.href=paymentWhatsappLink(q,due);
 whatsapp.target="_blank";whatsapp.rel="noopener noreferrer";
 actions.append(whatsapp);panel.append(actions);
 panel.append(make("p",
  "Depois de pagar, toque em “Já paguei”: a declaração fica registrada nesta conversa e a PROXITI confere no banco. "+
  "Não há confirmação automática — o estado aqui é “declarado, aguardando conferência” até ele responder. "+
  (kind==="split"?
   "Confirmada a primeira metade, começa o checklist guiado; o relatório sai em até 3 dias úteis após as evidências completas, e a segunda metade só é paga na entrega dele. Se o relatório atrasar, devolvemos o que foi pago.":
   kind==="monthly"?
   "Confirmada a primeira mensalidade, começa o mês de acompanhamento; o vencimento das seguintes é como combinar, sem cobrança automática.":
   "Confirmado o pagamento, começa o checklist guiado e o sprint de 7 dias por mensagem."),
  "customer-payment-next"));
 return panel;
}

const emailConfirmationPending=error=>error?.code==="email_not_confirmed"||
 /email not confirmed/i.test(error?.message||"");
let pendingConfirmationEmail="";
function showEmailConfirmation(email,created=false){
 pendingConfirmationEmail=email||pendingConfirmationEmail;
 formMode("login");
 if(pendingConfirmationEmail)el("customer-login-email").value=pendingConfirmationEmail;
 el("customer-resend-confirmation").hidden=false;
 notify((created?"Conta criada! Falta confirmar seu e-mail":"Seu e-mail ainda não foi confirmado")+
  (pendingConfirmationEmail?": enviamos um link para "+pendingConfirmationEmail:"")+
  ". Clique nele e depois entre aqui. Não achou? Veja spam ou lixo eletrônico.",
  false,"customer-auth-status");
}
/* Redirect Auth: https://proxiti.com.br/minha-proxiti/ precisa estar na allowlist do Supabase; sem isso o Supabase cai no Site URL (painel). Login sem senha removido por decisão de Humberto (26/12/2026): entrada só com senha. O retorno de confirmação/recuperação chega no hash ou ?code=; capturamos erro antes do cliente Supabase e limpamos a URL depois. */
const authReturn=(()=>{
 const hash=new URLSearchParams(location.hash.replace(/^#/,""));
 const query=new URLSearchParams(location.search);
 return {
  error:hash.get("error_code")||query.get("error_code")||
   hash.get("error")||query.get("error")||"",
  code:query.get("code")||"",
  hasSession:hash.has("access_token")
 };
})();
let authReturnHandled=false;
function cleanAuthUrl(){
 try{
  const url=new URL(location.href);
  for(const key of ["code","error","error_code","error_description","sb"])
   url.searchParams.delete(key);
  url.hash="";
  history.replaceState(null,"",url.pathname+url.search);
 }catch{history.replaceState(null,"",location.pathname);}
}
function showAuthLinkProblem(){
 formMode("login");
 notify("Este link expirou ou já foi usado. Entre com a sua senha ou toque em Esqueci minha senha. Se precisar, chame no WhatsApp (41) 8823-5598.",true,"customer-auth-status");
}
/* Oferta redesenhada (21/12/2026): não há sessão para agendar nem
   modalidade para escolher. O painel "schedule" virou prazos de resposta
   assíncronos; a lista abaixo é só histórico de solicitações antigas.
   fmtSchedule fica para exibir esse histórico em horário de Curitiba. */
const SCHEDULE_TZ="America/Sao_Paulo";
const fmtSchedule=value=>value?new Date(value).toLocaleString("pt-BR",
 {dateStyle:"short",timeStyle:"short",timeZone:SCHEDULE_TZ}):"A confirmar";
let profileBaseline="",profileDirty=false;
let db=null,user=null,dashboard=null,partners=[],view="home",activeTicket=null,ticketFilter="all",
 refreshId=0,busy=false,recovery=false,quotesAt=new Map(),ticketPolling=null;
const authenticated=()=>!!user&&!!dashboard&&!!db;
function notify(message,error=false,target="customer-app-status"){
 const n=el(target);n.textContent=message;n.className="status"+(error?" error":message.trim()?" success":"");
}
function syncAuthViewportHeight(){
 const panel=el("customer-auth-panel"),viewport=el("customer-auth-viewport");
 if(!panel||!viewport||viewport.hidden)return;
 const pane=panel.dataset.authMode==="signup"?document.querySelector(".auth-pane-signup"):document.querySelector(".auth-pane-login");
 if(!pane)return;
 const top=pane.getBoundingClientRect().top;
 let bottom=top;
 for(const child of pane.children){
  if(child.hidden)continue;
  bottom=Math.max(bottom,child.getBoundingClientRect().bottom);
 }
 viewport.style.height=Math.ceil(bottom-top+8)+"px";
}
function formMode(mode,focus=false){
 const sliding=mode==="login"||mode==="signup";
 const panel=el("customer-auth-panel");
 const viewport=el("customer-auth-viewport");
 panel.dataset.authMode=mode;
 viewport.hidden=!sliding;
 for(const [key,id] of [["login","customer-login-form"],["signup","customer-signup-form"]]){
  const form=el(id),pane=form.closest(".auth-pane");
  // Os dois formulários permanecem montados: só o trilho se move.
  form.hidden=!sliding;
  pane.inert=key!==mode;
  pane.setAttribute("aria-hidden",String(key!==mode));
  if(key===mode)pane.scrollTop=0;
 }
 el("customer-recovery-form").hidden=mode!=="forgot";
 el("customer-reset-form").hidden=mode!=="reset";
 for(const [key,id] of [["login","customer-show-login"],["signup","customer-show-signup"]]){
  el(id).classList.toggle("active",key===mode);
  el(id).setAttribute("aria-pressed",String(key===mode));
 }
 notify(" ",false,"customer-auth-status");
 requestAnimationFrame(syncAuthViewportHeight);
 if(focus){
  const target=mode==="signup"?el("customer-signup-form").querySelector("h2"):
   mode==="forgot"?el("customer-recovery-form").querySelector("h2"):
   mode==="reset"?el("customer-reset-form").querySelector("h2"):
   document.querySelector(".customer-login-head h2");
  target?.focus({preventScroll:true});
 }
}
addEventListener("resize",()=>requestAnimationFrame(syncAuthViewportHeight));
if(document.fonts?.ready)document.fonts.ready.then(()=>requestAnimationFrame(syncAuthViewportHeight));
let bootLoaderDone=false;
function clearSessionRestoring(){
 if(bootLoaderDone)return;bootLoaderDone=true;window.__proxitiBootDone=true;
 document.documentElement.classList.remove("customer-session-restoring");
 const restoring=el("customer-session-restoring");if(restoring)restoring.hidden=true;
 /* Remove de verdade: hidden perde para o display:grid!important inline,
    e esperar CSS/rAF pode travar o loader sobre o login. */
 if(typeof window.__proxitiHideBootLoader==="function")window.__proxitiHideBootLoader();
 else el("customer-boot-loader")?.remove();
}
function showArea(area){
 clearSessionRestoring();
 /* Logado, o login sai da tela de verdade: hidden + inert + aria-hidden.
    Sem isso, camada mobile com display:flex!important mostrava o formulário
    acima da área logada e parecia que a pessoa não tinha entrado. */
 for(const [id,name] of [["customer-auth","auth"],["customer-verify","verify"],["customer-app","app"]]){
  const node=el(id),off=area!==name;
  node.hidden=off;
  if(off)node.setAttribute("inert","");else node.removeAttribute("inert");
  node.setAttribute("aria-hidden",String(off));
 }
 document.body.dataset.customerArea=area;
}
function scrollToAccountContent(){
 const app=el("customer-app");if(!app||app.hidden)return;
 const header=document.querySelector(".customer-header");
 const offset=(header&&getComputedStyle(header).position==="fixed")?header.offsetHeight+10:10;
 const top=app.getBoundingClientRect().top+scrollY-offset;
 window.scrollTo({top:Math.max(0,top),behavior:"instant"});
}
function showAccess(title,message,canActivate=false){
 el("customer-verify-title").textContent=title;
 el("customer-verify-message").textContent=message;
 el("customer-activate-form").hidden=!canActivate;
 el("customer-verify-retry").hidden=canActivate;
 el("customer-activate-privacy").checked=false;
 notify("",false,"customer-verify-status");
 showArea("verify");
}
function stopPolling(){if(ticketPolling)clearInterval(ticketPolling);ticketPolling=null;}
function resetPrivate(){
 refreshId++;user=null;dashboard=null;partners=[];activeTicket=null;quotesAt.clear();stopPolling();
 conversationMessages=[];currentQuotes=null;ticketSummaries.clear();
 for(const id of ["customer-ticket-list","customer-home-tickets","customer-device-list",
 "customer-schedule-list","customer-partner-directory","customer-thread","customer-detail-quotes"])
  el(id).replaceChildren();
 el("customer-ticket-detail").hidden=true;notify("");
 clearEvidencePickers();
 el("customer-welcome").textContent="Cliente PROXITI";
 el("customer-sidebar-avatar").textContent="P";
 el("customer-email").textContent="";
 el("customer-home-first-name").textContent="você";
 for(const id of ["customer-metric-tickets","customer-metric-open","customer-metric-equipment"])
  el(id).textContent="0";
 showArea("auth");
}
function showView(next,focusHeading=false){
 if(!authenticated()||!["home","tickets","equipment","schedule","professionals","profile"].includes(next))return;
 view=next;document.body.dataset.customerView=next;
 el("customer-current-view").textContent={home:"Minha página",tickets:"Meus atendimentos",
  equipment:"Meus equipamentos",schedule:"Prazos de resposta",
  professionals:"Atendimento e avaliação",profile:"Meu perfil"}[next];
 for(const panel of document.querySelectorAll("[data-customer-panel]"))
  panel.hidden=panel.dataset.customerPanel!==next;
 for(const button of document.querySelectorAll("[data-customer-view]")){
  const selected=button.dataset.customerView===next;
  button.classList.toggle("active",selected);
  if(selected)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
 }
 if(next!=="tickets")stopPolling();
 else if(activeTicket)startPolling();
 scrollToAccountContent();
 if(focusHeading){
  const heading=document.querySelector(`[data-customer-panel="${next}"] h1,[data-customer-panel="${next}"] h2`);
  heading?.focus({preventScroll:true});
 }
}
function card(title,description){
 const n=make("article",undefined,"customer-record");
 n.append(make("strong",title),make("p",description));return n;
}
function badge(text,good=false){return make("span",text,"status-pill"+(good?" good":""));}
function button(label,callback,kind="secondary"){
 const n=make("button",label,kind);n.type="button";n.addEventListener("click",callback);return n;
}
function empty(host,message){host.replaceChildren(make("p",message,"customer-empty"));}
function setOptions(id,rows,prompt,value,label){
 const n=el(id),old=n.value;n.replaceChildren();
 const first=make("option",prompt);first.value="";n.append(first);
 for(const row of rows){const opt=make("option",label(row));opt.value=value(row);n.append(opt);}
 if(rows.some(x=>value(x)===old))n.value=old;
}
function tickets(){return dashboard?.tickets||[];}
function openTickets(){return tickets().filter(t=>!["closed","resolved"].includes(t.status));}
function populateRequestDevices(){
 const select=el("customer-request-device");if(!select)return;
 setOptions("customer-request-device",(dashboard?.devices||[]).filter(d=>!d.archived),
  "Nenhum equipamento específico",d=>d.id,d=>d.label);
}
let requestOpener=null,requestOriginView="tickets";
function setRequestMode(open){
 const panel=document.querySelector('[data-customer-panel="tickets"]');
 panel?.classList.toggle("request-open",open);
 el("customer-request-dialog").hidden=!open;
}
function formRequest(event,originView="tickets"){
 if(!authenticated())return;
 requestOriginView=originView;
 requestOpener=event?.currentTarget||el("customer-new-ticket");
 populateRequestDevices();
 showView("tickets");setRequestMode(true);
 el("customer-current-view").textContent="Novo chamado";
 scrollToAccountContent();
 requestForm.querySelector("h2")?.focus({preventScroll:true});
}
function openPlanRequest(plan,event){
 formRequest(event,"home");
 const presets={
  diagnostico:{type:"diagnostico",subject:"Quero solicitar o Diagnóstico (R$ 149)",
   description:"Quero o Diagnóstico de organização. Contem quantas pessoas trabalham na empresa e o que está mais bagunçado hoje: contas, arquivos, acessos ou backup."},
  organizacao:{type:"organizacao",subject:"Quero solicitar a Organização em 14 dias",
   description:"Quero a Organização em 14 dias. Contem quantas pessoas trabalham na empresa (até 5: R$ 899; até 12: R$ 1.499) e o que precisa ser arrumado primeiro."},
  essencial:{type:"acompanhamento",subject:"Usar 1 crédito do Essencial — atendimento remoto simples",
   description:"Quero usar 1 crédito do Essencial em um atendimento remoto simples de até 30 minutos. O problema é: "}};
 const preset=presets[plan];if(!preset)return;
 el("customer-request-type").value=preset.type;
 el("customer-request-level").value="pode_esperar";
 el("customer-request-subject").value=preset.subject;
 el("customer-request-description").value=preset.description;
 updateRequestForecast();
 el("customer-request-description").focus({preventScroll:true});
}
function planGrantSummary(){
 const grants=Array.isArray(planState?.grants)?planState.grants:[];
 const packages=Array.isArray(planState?.packages)?planState.packages:[];
 const nameFor=g=>g.package_snapshot?.name||packages.find(x=>x.id===g.plan_id)?.name||g.plan_id;
 const money=c=>{const v=Number(c);return Number.isFinite(v)&&v>0?(v/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL",minimumFractionDigits:v%100?2:0}):"";};
 const map=list=>list.map(g=>({grant:g,name:nameFor(g),value:money(g.amount_cents)}));
 return {pending:map(grants.filter(g=>g.status==="solicitada")),
  active:map(grants.filter(g=>g.status==="ativa")),
  paused:map(grants.filter(g=>g.status==="pausada"))};
}
function goToPlanPayment(planId){
 const step=document.querySelector('[data-plan-payment="'+planId+'"]')||el("customer-operation-title");
 step?.scrollIntoView({behavior:"smooth",block:"start"});
 step?.querySelector?.("a,button")?.focus({preventScroll:true});
}
function goToPlanArea(planId){
 const area=document.querySelector("[data-"+planId+"-liberado],[data-"+planId+"-liberada]")||el("customer-operation-title");
 area?.scrollIntoView({behavior:"smooth",block:"start"});
 area?.querySelector?.("a,button")?.focus({preventScroll:true});
}
function renderHome(){
 const account=dashboard.account||{},all=tickets(),open=openTickets(),devices=(dashboard.devices||[]).length;
 document.querySelector('[data-customer-panel="home"]')?.classList.toggle("is-empty",!all.length);
 el("customer-home-first-name").textContent=String(account.display_name||"").trim().split(/\s+/)[0]||"você";
 el("customer-metric-tickets").textContent=String(all.length);
 el("customer-metric-open").textContent=String(open.length);
 el("customer-metric-equipment").textContent=String(devices);
 el("customer-metric-tickets-note").textContent=all.length===0?
  "Seu histórico de chamados":all.length===1?"1 solicitação registrada":"Solicitações registradas";
 el("customer-metric-open-note").textContent=open.length===0?
  "Nenhum atendimento aberto":open.length===1?"1 atendimento aberto":"Atendimentos abertos";
 el("customer-metric-equipment-note").textContent=devices===0?
  "Cadastre o que você usa":devices===1?"1 dispositivo cadastrado":"Dispositivos cadastrados";
 const title=el("customer-home-hero-title"),accent=el("customer-home-hero-accent"),
  description=el("customer-home-hero-description"),heroAction=el("customer-home-action"),
  nextStatus=el("customer-next-status"),nextDescription=el("customer-next-description"),
  nextAction=el("customer-next-action"),recent=el("customer-home-tickets");
 recent.replaceChildren();
 const sorted=[...all].sort((a,b)=>(Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0));
 for(const t of sorted.slice(0,3))recent.append(ticketCard(t,true));
 if(!all.length)empty(recent,"Quando abrir um chamado, seus atendimentos aparecerão aqui.");
 const viewAll=el("customer-home-tickets-all");if(viewAll)viewAll.hidden=!all.length;
 const rank=t=>ticketState(t).waiting==="customer"?0:1;
 const priority=[...open].sort((a,b)=>rank(a)-rank(b)||
  ((Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0)))[0];
 const planSummary=planGrantSummary();
 const diagnosticoAtivo=planSummary.active.find(x=>x.grant.plan_id==="diagnostico");
 const aguardandoMaterial=diagnosticoAtivo&&
  (diagnosticoAtivo.grant.delivery_status||"aguardando_material")==="aguardando_material";
 if((planSummary.pending.length||aguardandoMaterial)&&(!priority||ticketState(priority).waiting!=="customer")){
  /* Um único próximo passo, numerado: material do Diagnóstico liberado vem
     antes de pagar plano solicitado. Sem dois pedidos competindo. */
  const order={diagnostico:0,essencial:1,organizacao:2};
  const pending=[...planSummary.pending].sort((a,b)=>
   (order[a.grant.plan_id]??9)-(order[b.grant.plan_id]??9));
  const steps=[];
  if(aguardandoMaterial)steps.push({label:"Enviar o material do Diagnóstico liberado, sem senhas",
   action:"Enviar material do Diagnóstico",
   run:()=>goToPlanArea("diagnostico")});
  for(const item of pending)steps.push({
   label:"Pagamento pendente — "+item.name+(item.value?" ("+item.value+")":""),
   action:"Ver pagamento do "+item.name,
   run:()=>goToPlanPayment(item.grant.plan_id)});
  const numbered=steps.map((step,i)=>(i+1)+". "+step.label);
  const setStepLines=(node,suffix="")=>node.replaceChildren(
   ...numbered.map(line=>make("span",line,"customer-next-step-line")),
   ...(suffix?[make("span",suffix,"customer-next-step-note")]:[]));
  title.firstChild.textContent=aguardandoMaterial?"Seu Diagnóstico está liberado. ":
   pending.length===1?"Pagamento pendente. ":"Pagamentos pendentes. ";
  accent.textContent=aguardandoMaterial?"Envie o material para começar.":"Confirme para liberar.";
  setStepLines(description,"Nada foi cobrado automaticamente.");
  heroAction.firstChild.textContent=steps[0].action+" ";
  heroAction.onclick=steps[0].run;
  nextStatus.textContent="SEU PRÓXIMO PASSO, EM ORDEM";
  setStepLines(nextDescription);
  el("customer-next-journey").textContent=planSummary.active.length?
   "Já liberado: "+planSummary.active.map(x=>x.name).join(", ")+".":"Nada foi cobrado automaticamente.";
  nextAction.firstChild.textContent=steps[0].action+" ";
  nextAction.onclick=steps[0].run;
 }else if(priority){
  const state=ticketState(priority);
  title.firstChild.textContent=state.waiting==="customer"?
   "O atendimento aguarda você. ":"Seu acompanhamento continua. ";
  accent.textContent="Acompanhe cada etapa.";
  description.textContent=open.length===1?
   "Você tem um atendimento em andamento. Veja abaixo o que acontece agora.":
   "Seus atendimentos estão organizados. O mais urgente aparece abaixo.";
  heroAction.firstChild.textContent="Ver meus atendimentos ";
  heroAction.onclick=()=>showView("tickets");
  nextStatus.textContent=state.waiting==="customer"?"AGUARDANDO VOCÊ":"AGUARDANDO A PROXITI";
  const reference=priority.reference?"Chamado #"+priority.reference:"Seu atendimento";
  nextDescription.textContent=reference+" · "+state.label+". Próximo passo: "+
   state.nextAction+" ("+state.dueLabel+").";
  el("customer-next-journey").textContent=state.missing.length?"Falta: "+state.missing.join("; ")+".":"";
  nextAction.firstChild.textContent=state.waiting==="customer"?
   "Responder ao atendimento ":"Ver atendimento ";
  nextAction.onclick=()=>void openTicket(priority.id);
 }else{
  title.firstChild.textContent="Precisou de ajuda? ";
  accent.textContent="IA orienta o simples. Humano assume o complexo.";
  description.textContent="Conte o problema, sem senha. Você aprova preço e horário antes.";
  heroAction.firstChild.textContent="Abrir chamado ";
  heroAction.onclick=formRequest;
  nextStatus.textContent="COMECE SEM PAGAR";
  el("customer-next-journey").textContent="Primeira conversa gratuita.";
  nextDescription.textContent=devices?
   "Nada pendente agora. Se der problema, abra um chamado.":
   "Nada pendente agora. Se der problema, abra um chamado.";
  nextAction.firstChild.textContent=devices?"Ver equipamentos ":"Cadastrar equipamento ";
  nextAction.onclick=()=>{
   showView("equipment");
   if(!devices){el("customer-device-create").open=true;el("customer-device-label").focus();}
  };
 }
}
function render(){
 if(!authenticated())return;
 const account=dashboard.account||{};
 el("customer-welcome").textContent=account.display_name||"Cliente PROXITI";
 el("customer-sidebar-avatar").textContent=String(account.display_name||"P").trim().charAt(0).toLocaleUpperCase("pt-BR")||"P";
 el("customer-email").textContent=user.email||"";el("customer-email").title=user.email||"";el("customer-sidebar-account").title=user.email?("Meu perfil · "+user.email):"Meu perfil";el("customer-sidebar-account").setAttribute("aria-label",user.email?("Abrir meu perfil, conta "+user.email):"Abrir meu perfil");
 const profileValues={"customer-profile-name":account.display_name||"",
  "customer-profile-email":user.email||"","customer-profile-phone":account.phone||"",
  "customer-profile-city":account.city||"",
  "customer-profile-channel":account.preferred_channel||"email"};
 for(const [id,value] of Object.entries(profileValues))
  if(document.activeElement!==el(id))el(id).value=value;
 if(!profileDirty)profileBaseline=profileSnapshot();
 syncProfileSave();
 renderHome();
 const list=el("customer-ticket-list");list.replaceChildren();
 const visible=tickets().filter(t=>ticketFilter==="all"?true:
  ticketFilter==="open"?!["closed","resolved"].includes(t.status):
  ticketFilter==="waiting"?ticketState(t).waiting==="customer":
  ticketFilter==="waiting_proxiti"?ticketState(t).waiting==="proxiti":
  ["closed","resolved"].includes(t.status));
 for(const t of visible)list.append(ticketCard(t,false));
 if(!tickets().length)empty(list,"Nenhum atendimento vinculado por enquanto.");
 else if(!visible.length)empty(list,"Nenhum atendimento nesta situação.");
 for(const button of document.querySelectorAll("[data-ticket-filter]")){
  const selected=button.dataset.ticketFilter===ticketFilter;
  button.classList.toggle("active",selected);
  button.setAttribute("aria-pressed",String(selected));
 }
 const active=activeTicket&&tickets().find(t=>t.id===activeTicket);
 if(!active){activeTicket=null;stopPolling();el("customer-ticket-detail").hidden=true;}
 else{
  el("customer-ticket-detail-title").textContent="Chamado #"+active.reference+" · "+active.subject;
  renderTicketState(active);
 }
 const firstOpen=openTickets()[0];
 const stageSummary=planGrantSummary();
 el("customer-schedule-stage").textContent=firstOpen?
  journeyLine(ticketState(firstOpen)):
  stageSummary.active.length||stageSummary.pending.length?
   "Sua etapa atual: "+[
    ...stageSummary.active.map(x=>x.name+" liberado"),
    ...stageSummary.pending.map(x=>x.name+" solicitado, aguardando confirmação de pagamento")
   ].join("; ")+".":
   "Sua etapa atual: primeira conversa gratuita. Abra um chamado; Diagnóstico, Essencial e Organização só entram depois da sua solicitação e confirmação.";
 renderDevices();renderSchedules();renderPartners();renderLinkChoices();populateRequestDevices();renderOperation();
}

async function planAction(rpcName,okMessage){
 try{planState=await read(db.rpc(rpcName));renderOperation();notify(okMessage);}
 catch(e){notify(err(e));}
}
const PLAN_TIERS={organizacao:[
 {amount_cents:89900,label:"Até 5 pessoas",price:"R$ 899"},
 {amount_cents:149900,label:"Até 12 pessoas",price:"R$ 1.499"}]};
function planMoney(cents){
 const value=Number(cents);
 return Number.isFinite(value)&&value>0?
  (value/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL",minimumFractionDigits:value%100?2:0}):"";
}
function planTier(planId,amountCents){
 return (PLAN_TIERS[planId]||[]).find(t=>t.amount_cents===Number(amountCents))||null;
}
function storedPlanTier(planId){
 try{return planTier(planId,localStorage.getItem("proxiti-plan-tier-"+planId));}catch{return null;}
}
async function requestPlan(planId,amountCents){
 try{
  try{
   planState=await read(db.rpc("proxiti_customer_request_plan_amount",
    {p_plan:planId,p_amount_cents:amountCents||null}));
  }catch{
   /* V23 ainda não aplicada: registra a solicitação e guarda a faixa neste aparelho. */
   planState=await read(db.rpc("proxiti_customer_request_plan",{p_plan:planId}));
  }
  if(amountCents)try{localStorage.setItem("proxiti-plan-tier-"+planId,String(amountCents));}catch{}
  renderOperation();
  notify("Solicitação registrada. Agora siga a etapa de pagamento no card do plano: nada foi ativado nem cobrado ainda.");
  const step=document.querySelector('[data-plan-payment="'+planId+'"]');
  step?.scrollIntoView({behavior:"smooth",block:"center"});
  step?.querySelector("a,button")?.focus({preventScroll:true});
 }catch(e){
  openPlanRequest(planId);
 }
}
function planPaymentStep(plan,grant){
 const tier=planTier(plan.id,grant?.amount_cents)||storedPlanTier(plan.id);
 const amount=tier?.amount_cents||grant?.amount_cents||plan.price_cents;
 const value=planMoney(amount)||plan.price_label||plan.price||"";
 const suffix=plan.id==="essencial"?"/mês":"";
 const step=make("section",undefined,"customer-plan-payment");
 step.dataset.planPayment=plan.id;
 step.setAttribute("aria-label","Etapa de pagamento de "+(plan.name||plan.label));
 step.append(make("strong","Etapa de pagamento"),
  make("p","Valor solicitado: "+value+suffix+(tier?" · "+tier.label:"")+"."));
 const steps=make("ol");
 for(const item of [
  "Você solicitou. O plano ainda não está ativo e nada foi cobrado aqui.",
  "Toque no WhatsApp para receber as instruções de pagamento da PROXITI.",
  "Pague somente pelas instruções recebidas e envie o comprovante no mesmo WhatsApp.",
  "A PROXITI confere e libera o conteúdo aqui. Só então o plano fica ativo."])
  steps.append(make("li",item));
 step.append(steps);
 const text="Olá, PROXITI. Solicitei "+(plan.name||plan.label)+" na Minha PROXITI"+
  (tier?" ("+tier.label+")":"")+". Valor: "+value+suffix+
  ". Quero as instruções de pagamento e envio o comprovante por aqui.";
 const whatsapp=make("a","Receber instruções e enviar comprovante no WhatsApp","primary customer-plan-whatsapp");
 whatsapp.href=proxitiWhatsappLink(text);
 whatsapp.target="_blank";whatsapp.rel="noopener noreferrer";
 step.append(whatsapp,
  make("p","Não pague para chave ou link enviado por outro número. Em caso de dúvida, confirme aqui antes.","customer-plan-payment-note"));
 const billing=planState?.billing||{};
 if(billing.automatic_enabled&&billing.checkout_url){
  const checkout=button("Pagar agora",()=>{
   const url=new URL(billing.checkout_url);
   url.searchParams.set("plan_id",plan.id);
   if(amount)url.searchParams.set("amount_cents",String(amount));
   if(user?.id)url.searchParams.set("user_id",user.id);
   location.href=url.toString();
  });checkout.className="secondary";step.append(checkout);
 }
 return step;
}

function diagnosticoLiberado(grant){
 const section=make("section",undefined,"customer-diagnostico-liberado");
 section.dataset.diagnosticoLiberado="true";
 section.setAttribute("aria-label","Área liberada do Diagnóstico");
 const status=grant?.delivery_status||"aguardando_material";
 const labels={aguardando_material:"Aguardando material",em_analise:"Em análise",relatorio_pronto:"Relatório pronto"};
 section.append(make("strong","Seu Diagnóstico liberado"),
  make("p","Guia simples: envie o material abaixo, sem senhas. A PROXITI analisa e devolve o relatório com prioridades aqui nesta página."));
 const statusBox=make("div",undefined,"customer-diagnostico-status");
 statusBox.append(make("span","Status"),make("strong",labels[status]||labels.aguardando_material));
 const steps=make("ol",undefined,"customer-diagnostico-steps");
 for(const [key,label] of Object.entries(labels)){
  const item=make("li",label);if(key===status)item.className="is-current";steps.append(item);
 }
 statusBox.append(steps);section.append(statusBox);
 section.append(make("strong","O que enviar"));
 const material=make("ul");
 for(const item of [
  "Quantas pessoas trabalham na empresa e quem cuida da tecnologia hoje.",
  "Quais contas e sistemas a empresa usa, sem enviar senhas.",
  "Onde ficam os arquivos importantes e quem precisa acessar.",
  "Como o backup é feito hoje, se existir.",
  "Acessos que preocupam: quem entra, quem saiu e o que ninguém sabe onde está.",
  "Vencimentos e renovações importantes que você conhece.",
  "O que está mais bagunçado ou travando o trabalho agora."])
  material.append(make("li",item));
 section.append(material,
  make("p","Prazo: relatório em até 2 dias úteis depois que o material completo chegar."),
  make("p","Abatimento: os R$ 149 deste Diagnóstico são abatidos da Organização se você contratar em até 15 dias."));
 const report=String(grant?.delivery_report||"").trim();
 section.append(make("strong","Relatório final com prioridades"));
 if(status==="relatorio_pronto"&&report){
  const box=make("div",undefined,"customer-diagnostico-report");
  for(const line of report.split(/\n+/).filter(Boolean))box.append(make("p",line));
  section.append(box);
 }else{
  section.append(make("p",status==="em_analise"?
   "Seu material está em análise. O relatório final com prioridades aparece aqui quando estiver pronto.":
   "O relatório final com prioridades aparece aqui depois da análise do material completo."));
 }
 section.append(make("p","Não libera organização feita, créditos do Essencial, visita, remoto ou correção dos problemas. Isso só entra com contratação separada.","customer-plan-lock"));
 const text="Olá, PROXITI. Meu Diagnóstico está liberado na Minha PROXITI e quero enviar o material para análise, sem senhas.";
 const whatsapp=make("a","Enviar material pelo WhatsApp","primary customer-plan-whatsapp");
 whatsapp.href=proxitiWhatsappLink(text);
 whatsapp.target="_blank";whatsapp.rel="noopener noreferrer";
 section.append(whatsapp);
 return section;
}
function essencialLiberado(grant,paused=false){
 const section=make("section",undefined,"customer-essencial-liberado customer-diagnostico-liberado");
 section.dataset.essencialLiberado="true";
 section.setAttribute("aria-label","Área liberada do Essencial");
 const balance=Math.max(0,Math.min(5,Number(planState?.credit_balance)||0));
 const expiry=balance>0?planState?.next_expiry:null;
 const cycleEnd=planState?.subscription?.current_period_end;
 const reviews=(Array.isArray(planState?.essencial_reviews)?planState.essencial_reviews:[])
  .filter(r=>!grant?.id||r.grant_id===grant.id);
 const labels={agendada:"Revisão agendada",em_revisao:"Em revisão",relatorio_pronto:"Relatório pronto"};
 const current=reviews[0]||null;
 section.append(make("strong",paused?"Seu Essencial pausado":"Seu Essencial liberado"),
  make("p","Revisão mensal, créditos remotos e histórico ficam aqui. Sem fidelidade: você pode pausar ou cancelar quando quiser."));
 const statusBox=make("div",undefined,"customer-diagnostico-status");
 statusBox.append(make("span","Revisão mensal"),
  make("strong",current?labels[current.status]||labels.agendada:"Revisão agendada"));
 const steps=make("ol",undefined,"customer-diagnostico-steps");
 for(const [key,label] of Object.entries(labels)){
  const item=make("li",label);if(key===(current?.status||"agendada"))item.className="is-current";steps.append(item);
 }
 statusBox.append(steps);section.append(statusBox);
 if(current?.status==="relatorio_pronto"&&String(current.report||"").trim()){
  const box=make("div",undefined,"customer-diagnostico-report");
  box.append(make("strong","Relatório da revisão mensal"));
  for(const line of String(current.report).split(/\n+/).filter(Boolean))box.append(make("p",line));
  section.append(box);
 }else section.append(make("p","O relatório da revisão mensal aparece aqui quando estiver pronto."));
 section.append(make("strong","Créditos remotos"),
  make("p","Saldo: "+balance+(balance===1?" crédito":" créditos")+" de 5 no máximo. Entram 4 por mês; 1 pode acumular. Cada crédito paga 1 atendimento remoto simples de até 30 min."+
   (cycleEnd?" Ciclo atual até "+fmtDay(cycleEnd)+".":"")));
 if(expiry)section.append(make("p","Aviso de expiração: próximo crédito expira em "+fmtDay(expiry)+". Avisamos 7 dias antes.","customer-plan-lock"));
 const useCredit=button(balance>0?"Usar 1 crédito em atendimento remoto":"Sem crédito disponível agora",event=>{
  if(balance>0&&!paused)openPlanRequest("essencial",event);
 });
 useCredit.className="primary customer-plan-whatsapp";useCredit.disabled=balance<=0||paused;
 useCredit.dataset.essencialUseCredit="true";section.append(useCredit);
 const entries=Array.isArray(planState?.statement)?planState.statement:[];
 section.append(make("strong","Extrato de créditos"));
 if(entries.length&&window.PROXITI_OPERACAO){
  for(const entry of entries.slice(0,10)){
   const line=window.PROXITI_OPERACAO.statementLine(entry),row=make("div",undefined,"customer-statement-row");
   row.append(make("span",line.label),make("span",fmtDay(line.createdAt)),make("strong",line.sign));
   section.append(row);
  }
 }else section.append(make("p","Nenhum lançamento de crédito ainda."));
 section.append(make("strong","Histórico de revisões"));
 if(reviews.length){
  const list=make("ul");
  for(const review of reviews.slice(0,12)){
   const when=review.reviewed_at||review.updated_at||review.created_at;
   list.append(make("li",(labels[review.status]||review.status)+(when?" · "+fmtDay(when):"")+
    (review.status==="relatorio_pronto"&&review.report?" · relatório disponível acima":"")));
  }
  section.append(list);
 }else section.append(make("p","Nenhuma revisão registrada ainda. A primeira revisão mensal será registrada aqui."));
 section.append(make("p","Não libera visita presencial incluída, organização completa, peça, licença ou remoto ilimitado. Isso só entra com contratação separada e preço aprovado antes.","customer-plan-lock"));
 return section;
}

const ORGANIZACAO_ITEMS=[
 ["contas","Contas","lista as contas e sistemas da empresa e quem é dono de cada um","confirma quais contas são da empresa"],
 ["acessos","Acessos","revisa quem entra em cada conta e ajusta o que for aprovado","aprova cada remoção ou mudança de acesso"],
 ["arquivos","Arquivos","organiza onde cada arquivo importante mora","confirma o lugar certo de cada arquivo"],
 ["backup","Backup","configura ou confere o backup e faz o teste de recuperação","aprova a janela do teste de backup"],
 ["responsaveis","Responsáveis","registra um responsável por conta, arquivo e vencimento","indica quem responde por cada item"],
 ["vencimentos","Vencimentos","lista renovações, datas e responsáveis","confirma datas e valores conhecidos"]];
function organizacaoLiberada(grant,paused=false){
 const section=make("section",undefined,"customer-organizacao-liberada customer-diagnostico-liberado");
 section.dataset.organizacaoLiberada="true";
 section.setAttribute("aria-label","Área liberada da Organização");
 const labels={pendente:"Pendente",em_andamento:"Em andamento",conferido:"Conferido"};
 const saved={};
 for(const item of (Array.isArray(planState?.organizacao_items)?planState.organizacao_items:[]))
  if(!grant?.id||item.grant_id===grant.id)saved[item.item_key]=item.status;
 const done=ORGANIZACAO_ITEMS.filter(([key])=>saved[key]==="conferido").length;
 section.append(make("strong",paused?"Sua Organização pausada":"Sua Organização liberada"),
  make("p","Plano de execução em 14 dias corridos: a PROXITI organiza contas, acessos, arquivos, backup, responsáveis e vencimentos. Você aprova e confere em cerca de 1–2 horas distribuídas nos 14 dias."));
 const statusBox=make("div",undefined,"customer-diagnostico-status");
 statusBox.append(make("span","Andamento"),make("strong",done+" de "+ORGANIZACAO_ITEMS.length+" itens conferidos"));
 const steps=make("ol",undefined,"customer-diagnostico-steps");
 for(const label of ["Pré-requisitos prontos","Organização em andamento","Conferência final"]){
  const item=make("li",label);
  if((done===0&&label==="Pré-requisitos prontos")||(done>0&&done<ORGANIZACAO_ITEMS.length&&label==="Organização em andamento")||(done===ORGANIZACAO_ITEMS.length&&label==="Conferência final"))item.className="is-current";
  steps.append(item);
 }
 statusBox.append(steps);section.append(statusBox);
 section.append(make("p","O prazo de 14 dias só começa quando os pré-requisitos estiverem prontos: contrato assinado, responsável indicado, agenda combinada, lista inicial aprovada, acessos mínimos sem senha e janela de teste de backup combinada."));
 section.append(make("strong","Checklist da organização"));
 const list=make("ul",undefined,"customer-organizacao-checklist");
 for(const [key,name,proxiti,cliente] of ORGANIZACAO_ITEMS){
  const status=labels[saved[key]]?saved[key]:"pendente";
  const row=make("li",undefined,"customer-organizacao-item is-"+status);
  const head=make("div",undefined,"customer-organizacao-item-head");
  head.append(make("strong",name),make("span",labels[status],"customer-organizacao-pill"));
  row.append(head,make("p","A PROXITI faz: "+proxiti+". Você aprova: "+cliente+"."));
  list.append(row);
 }
 section.append(list);
 const finalCheck=String(grant?.organizacao_final_check||"").trim();
 section.append(make("strong","Conferência final"));
 if(finalCheck){
  const box=make("div",undefined,"customer-diagnostico-report");
  for(const line of finalCheck.split(/\n+/).filter(Boolean))box.append(make("p",line));
  section.append(box);
 }else section.append(make("p","No fim dos 14 dias, conferimos item por item com você. O resultado da conferência final aparece aqui."));
 const nextCare=String(grant?.organizacao_next_care||"").trim();
 section.append(make("strong","Próximos cuidados"));
 if(nextCare){
  const box=make("div",undefined,"customer-diagnostico-report");
  for(const line of nextCare.split(/\n+/).filter(Boolean))box.append(make("p",line));
  section.append(box);
 }else section.append(make("p","Depois da conferência, registramos aqui os próximos cuidados para a organização não se perder de novo."));
 section.append(make("p","Não libera Essencial, créditos, visita ilimitada, peça, licença ou trabalho fora do escopo aprovado. Isso só entra com contratação separada e preço aprovado antes.","customer-plan-lock"));
 const text="Olá, PROXITI. Minha Organização está liberada na Minha PROXITI e quero aprovar a lista inicial para começar os 14 dias.";
 const whatsapp=make("a","Aprovar lista inicial pelo WhatsApp","primary customer-plan-whatsapp");
 whatsapp.href=proxitiWhatsappLink(text);
 whatsapp.target="_blank";whatsapp.rel="noopener noreferrer";
 section.append(whatsapp);
 return section;
}

function planGuide(plan,grant){
 const guide=make("details",undefined,"customer-plan-guide");
 guide.open=false;
 const summary=make("summary");summary.append(document.createTextNode(grant?.status==="ativa"?"Conteúdo liberado do seu pacote":"Ver o guia completo do pacote"),make("span","›","customer-chevron"));guide.append(summary);
 const source=grant?.status==="ativa"&&grant.package_snapshot?.included?grant.package_snapshot:plan;
 const addList=(title,items)=>{
  if(!Array.isArray(items)||!items.length)return;
  guide.append(make("strong",title));
  const list=make("ul");
  for(const item of items)list.append(make("li",String(item)));
  guide.append(list);
 };
 addList("O que vem neste pacote",source.included);
 addList("O que não vem",source.excluded);
 const activeNext={diagnostico:"Envie o material pedido pela PROXITI e acompanhe o relatório por aqui.",
  essencial:"Use seus créditos e a revisão mensal pelo atendimento aqui na Minha PROXITI.",
  organizacao:"Aprove a lista inicial e acompanhe a organização em 14 dias por aqui."}[plan.id]||
  "Use o conteúdo liberado e acompanhe o andamento por aqui.";
 const activeHow={diagnostico:"Acompanhe aqui o guia, o próximo passo e o relatório quando estiver pronto. São cerca de 30–45 minutos do seu lado.",
  essencial:"Abra um chamado simples e use 1 crédito por atendimento remoto de até 30 min. O saldo e o extrato ficam nesta página.",
  organizacao:"Você aprova e confere em cerca de 1–2 horas distribuídas nos 14 dias. Acompanhe o andamento e o próximo passo nesta página."}[plan.id]||
  "Use o conteúdo liberado e acompanhe o andamento por aqui.";
 const requestedNext="Você já solicitou. Siga a etapa de pagamento neste card: receba as instruções no WhatsApp, pague só por elas e envie o comprovante. O conteúdo libera depois da conferência da PROXITI.";
 const requestedHow="Enquanto aguarda confirmação, nada fica ativo nem é cobrado. Depois da liberação, o conteúdo do pacote aparece neste card.";
 for(const [title,value] of [["Próximo passo",grant?.status==="ativa"?activeNext:grant?.status==="solicitada"?requestedNext:source.next_step],["Prazo",source.deadline],["Como usar",grant?.status==="ativa"?activeHow:grant?.status==="solicitada"?requestedHow:source.how_to_use]]){
  if(!value)continue;
  const p=make("p");p.append(make("strong",title+": "),document.createTextNode(String(value)));guide.append(p);
 }
 if(grant?.status!=="ativa")
  guide.append(make("p","O conteúdo só é liberado depois da aprovação da PROXITI ou do pagamento confirmado. Solicitar não ativa nem cobra.","customer-plan-lock"));
 return guide;
}
function renderPlans(){
 const host=el("customer-plans");if(!host||!window.PROXITI_OPERACAO)return;
 const op=window.PROXITI_OPERACAO,sub=planState?.subscription||null;
 const packages=(Array.isArray(planState?.packages)&&planState.packages.length?planState.packages:op.PLANS)
  .slice().sort((a,b)=>(a.sort_order||100)-(b.sort_order||100)||(a.price_cents||0)-(b.price_cents||0));
 const grants=Array.isArray(planState?.grants)?planState.grants:[];
 const grantFor=id=>grants.find(g=>g.plan_id===id&&["solicitada","ativa","pausada"].includes(g.status));
 const subStatus=String(sub?.status||"").trim().toLocaleLowerCase("pt-BR");
 const legacyActive=["ativa","ativo","active"].includes(subStatus);
 const legacyPaused=["pausada","pausado","paused"].includes(subStatus);
 host.replaceChildren();
 const grid=make("div",undefined,"customer-plan-grid");
 for(const plan of packages){
  const grant=grantFor(plan.id);
  const active=grant?.status==="ativa"||(plan.id==="essencial"&&legacyActive&&!grant);
  const paused=grant?.status==="pausada"||(plan.id==="essencial"&&legacyPaused&&!grant);
  const requested=grant?.status==="solicitada";
  const cardEl=make("article",undefined,"customer-plan-card"+(active?" is-featured is-current":""));
  const badge=active?"Conteúdo liberado":paused?"Pausado":requested?"Solicitado · aguardando confirmação":"Não contratado";
  cardEl.append(make("span",plan.kicker||"PLANO","customer-plan-kicker"),
   (()=>{const b=make("span",badge,"customer-plan-badge is-static");b.setAttribute("aria-label","Situação do plano: "+badge);return b})(),make("strong",plan.name||plan.label),
   (()=>{const price=make("span","","customer-plan-price");
    for(const part of String(plan.price_label||plan.price||"").split(" · "))price.append(make("span",part));
    return price})(),
   make("p",plan.summary||plan.detail||""));
  cardEl.append(make("p",active?
   "Este plano foi liberado para você. Todo o conteúdo contratado está no guia abaixo.":
   paused?"Este plano está pausado. Retome quando quiser; nada novo é cobrado sem confirmação.":
   requested?"Você solicitou este plano. Ele ainda não está ativo: a PROXITI confirma escopo e pagamento antes de liberar.":
   "Não contratado. Solicitar não ativa nem cobra nada.","customer-plan-status"));
  if(requested)cardEl.append(planPaymentStep(plan,grant));
  if(active&&plan.id==="diagnostico")cardEl.append(diagnosticoLiberado(grant));
  if((active||paused)&&plan.id==="essencial")cardEl.append(essencialLiberado(grant,paused));
  if((active||paused)&&plan.id==="organizacao")cardEl.append(organizacaoLiberada(grant,paused));
  cardEl.append(planGuide(plan,grant));
  const actions=make("div",undefined,"record-actions");
  if(active&&plan.id==="essencial"){
   const pauseButton=button("Pausar",()=>void planAction("proxiti_customer_pause_essencial","Essencial pausado."));
   pauseButton.dataset.planAction="pausar-essencial";actions.append(pauseButton);
   const cancelButton=button("Cancelar sem fidelidade",()=>{
    if(window.confirm("Cancelar o Essencial agora, sem fidelidade? O conteúdo e os créditos deste plano serão encerrados."))
     void planAction("proxiti_customer_deactivate_essencial","Essencial desativado agora. Nenhum plano fica ativo sem nova solicitação e confirmação.");
   });cancelButton.dataset.planAction="cancelar-essencial";actions.append(cancelButton);
  }else if(paused&&plan.id==="essencial"){
   actions.append(button("Retomar Essencial",()=>void planAction("proxiti_customer_activate_essencial","Essencial retomado.")));
   actions.append(button("Cancelar sem fidelidade",()=>void planAction("proxiti_customer_deactivate_essencial","Essencial cancelado agora, sem fidelidade.")));
  }else if(!active&&!requested){
   const billing=planState?.billing||{};
   if(billing.automatic_enabled&&billing.checkout_url){
    const checkout=button("Assinar e pagar",()=>{
     const url=new URL(billing.checkout_url);
     url.searchParams.set("plan_id",plan.id);
     if(user?.id)url.searchParams.set("user_id",user.id);
     location.href=url.toString();
    });actions.append(checkout);
   }
   let tierSelect=null;
   if(PLAN_TIERS[plan.id]){
    const label=make("label","Quantas pessoas trabalham na empresa?","customer-plan-tier");
    tierSelect=make("select");
    tierSelect.setAttribute("aria-label","Faixa da Organização");
    const placeholder=make("option","Escolha a faixa");placeholder.value="";tierSelect.append(placeholder);
    for(const tier of PLAN_TIERS[plan.id]){
     const option=make("option",tier.label+" · "+tier.price);
     option.value=String(tier.amount_cents);tierSelect.append(option);
    }
    label.append(tierSelect);actions.append(label);
   }
   const requestButton=button("Solicitar "+(plan.name||plan.label),()=>{
    const amount=tierSelect?Number(tierSelect.value):plan.price_cents;
    if(tierSelect&&!amount){notify("Escolha a faixa da Organização antes de solicitar.",true);tierSelect.focus();return;}
    void requestPlan(plan.id,amount);
   });
   if(tierSelect){
    requestButton.disabled=true;
    tierSelect.addEventListener("change",()=>{requestButton.disabled=!tierSelect.value;});
   }
   actions.append(requestButton);
  }
  if(actions.children.length)cardEl.append(actions);
  grid.append(cardEl);
 }
 host.append(grid,make("p",
  "Sem plano, você paga só o atendimento avulso, com preço aprovado antes: remoto desde R$ 129 e visita em Curitiba desde R$ 199.",
  "customer-help"));
 const essencialGrant=grantFor("essencial");
 const subActive=essencialGrant?.status==="ativa"||legacyActive;
 const subPaused=essencialGrant?.status==="pausada"||legacyPaused;
 const balance=Number(planState?.credit_balance);
 const hasEssencial=subActive||subPaused;
 const safeBalance=hasEssencial&&Number.isFinite(balance)?Math.max(0,Math.min(5,balance)):0;
 const showExpiry=hasEssencial&&safeBalance>0?planState?.next_expiry:null;
 const showCycleEnd=hasEssencial?sub?.current_period_end:null;
 document.querySelector(".customer-credit-hero")?.classList.toggle("is-compact",!hasEssencial);
 const balanceEl=el("customer-credit-balance");
 if(balanceEl)balanceEl.textContent=String(safeBalance);
 const dots=el("customer-credit-dots");
 if(dots)[...dots.children].forEach((dot,index)=>dot.classList.toggle("is-filled",index<safeBalance));
 const pill=el("customer-billing-pill");
 const summary=planGrantSummary();
 const pendingLabel=summary.pending.length===1?"1 pagamento pendente":summary.pending.length+" pagamentos pendentes";
 if(pill)pill.textContent=summary.active.length?
  summary.active.map(x=>x.name).join(", ")+" liberado":
  subPaused?"Essencial pausado":"Nenhum plano liberado ainda";
 el("customer-credits").textContent=
  (subActive?"No seu Essencial liberado, você tem ":"Você ainda não tem Essencial ativo. Créditos atuais: ")+safeBalance+
  (safeBalance===1?" crédito":" créditos")+". Entram 4 por mês no Essencial; 1 pode acumular, por isso o máximo é 5. "+
  "Cada crédito paga 1 atendimento remoto simples de até 30 min."+
  (showExpiry?" Próximo crédito expira em "+fmtDay(showExpiry)+".":
   showCycleEnd?" Ciclo atual até "+fmtDay(showCycleEnd)+".":"");
 const cycle=el("customer-credit-cycle");
 if(cycle)cycle.textContent=[showCycleEnd?"Ciclo até "+fmtDay(showCycleEnd):"",
  showExpiry?"expira em "+fmtDay(showExpiry):""].filter(Boolean).join(" · ");
 const expiryNote=el("customer-credit-expiry-note");
 if(expiryNote)expiryNote.textContent=showExpiry?
  "Próximo crédito expira em "+fmtDay(showExpiry)+". Avisamos 7 dias antes.":
  hasEssencial?"1 crédito acumula para o mês seguinte, até 5 no total.":
  "Créditos só existem com o Essencial liberado.";
 const statement=el("customer-credit-statement");statement.replaceChildren();
 const entries=hasEssencial&&Array.isArray(planState?.statement)?planState.statement:[];
 if(entries.length){
  statement.append(make("strong","Extrato de créditos"));
  for(const entry of entries.slice(0,10)){
   const line=op.statementLine(entry),row=make("div",undefined,"customer-statement-row");
   row.append(make("span",line.label),make("span",fmtDay(line.createdAt)),make("strong",line.sign));
   statement.append(row);
  }
 }
}
function renderOperation(){
 const host=el("customer-notifications");if(!host||!window.PROXITI_OPERACAO)return;
 renderPlans();
 const notes=window.PROXITI_OPERACAO.deriveNotifications(
  {tickets:tickets(),quotes:currentQuotes||[]});
 host.replaceChildren();
 /* Pagamento pendente aparece uma vez só: no Próximo passo numerado e no
    card do plano. Avisos ficam para chamado/proposta/prazo. */
 if(!notes.length){
  const summary=planGrantSummary();
  const diagnostico=summary.active.find(x=>x.grant.plan_id==="diagnostico");
  const aguardandoMaterial=diagnostico&&
   (diagnostico.grant.delivery_status||"aguardando_material")==="aguardando_material";
  const pendingText=summary.pending.length===1?"1 pagamento pendente":
   summary.pending.length+" pagamentos pendentes";
  host.append(make("p",summary.pending.length?
   "Você tem "+pendingText+" no Próximo passo acima. Além disso, nenhum outro aviso agora.":
   aguardandoMaterial?
   "Seu Diagnóstico liberado aguarda o material no Próximo passo acima. Além disso, nenhum outro aviso agora.":
   "Nada precisa da sua atenção agora.","customer-empty"));
  return;
 }
 for(const n of notes.slice(0,5)){
  const row=make("div",undefined,"customer-notification");
  row.append(make("strong",n.title),make("p",n.body));
  if(n.ticketId)row.append(button("Abrir atendimento",()=>void openTicket(n.ticketId)));
  host.append(row);
 }
}
function ticketCard(t,compact=false){
 const item=card("#"+t.reference+" · "+t.subject,"Aberto em "+fmt(t.created_at));
 const {state,box}=stateLines(t,compact);
 item.append(badge(state.label,state.waiting==="done"));
 item.append(box);
 const assignedLabel=t.assigned_name?"PROXITI":"";
 if(assignedLabel&&state.owner!==assignedLabel)
  item.append(make("small","Responsável pelo atendimento: "+assignedLabel));
 const actions=make("div",undefined,"record-actions");
 actions.append(button("Abrir atendimento",()=>void openTicket(t.id)));
 item.append(actions);if(compact)item.classList.add("compact");return item;
}
function renderTicketState(t){
 const host=el("customer-ticket-state");if(!host)return;
 const state=ticketState(t);
 host.replaceChildren();
 const head=make("div",undefined,"customer-state-head");
 head.append(badge(state.label,state.waiting==="done"),
  make("strong","Próximo passo — dono: "+state.owner));
 host.append(head);
 host.append(make("p",state.label+" desde "+fmt(state.since)+" ("+state.sinceBasis+
  "). Próxima ação: "+state.nextAction+", "+state.dueLabel+".",
  "customer-state-next"));
 const journey=make("ol",undefined,"customer-journey");
 for(const key of ["triagem","raiox","implantacao","acompanhamento"]){
  const stage=STAGES[key],item=make("li");
  const current=state.stage.id===key||
   (key==="triagem"&&["duvida","outro"].includes(state.stage.id));
  if(current)item.setAttribute("aria-current","step");
  item.className=current?"is-current":"";
  item.append(make("strong",stage.label),make("span",stage.price));
  journey.append(item);
 }
 host.append(make("p","Etapa atual: "+state.stage.label+" · "+state.stage.price+
  ". Você só paga pacote se aceitar a proposta.","customer-state-stage"),journey);
 host.append(make("p",state.reading,"customer-state-reading"));
 if(state.missing.length){
  host.append(make("strong","O que falta para as informações ficarem completas:"));
  const list=make("ul",undefined,"customer-state-missing-list");
  for(const item of state.missing)list.append(make("li",item));
  host.append(list);
 }else host.append(make("p","Nada faltando da sua parte neste chamado."));
}
function renderDevices(){
 const host=el("customer-device-list");host.replaceChildren();
 const records=dashboard.devices||[];
 for(const device of records){
  const item=card(device.label,[DEVICE_TYPES[device.category]||"Equipamento",device.brand,device.model].filter(Boolean).join(" · "));
  if(device.notes)item.append(make("small",device.notes));
  const actions=make("div",undefined,"record-actions");
  actions.append(button("Editar",()=>{
   el("customer-device-id").value=device.id;
   for(const field of ["label","category","brand","model","notes"])
    el("customer-device-"+field).value=device[field]||"";
   el("customer-device-advanced").open=!!(device.brand||device.model||device.notes);
   showView("equipment");el("customer-device-create").open=true;el("customer-device-label").focus();
  }));
  actions.append(button("Arquivar",()=>void archiveDevice(device)));
  item.append(actions);host.append(item);
 }
 if(!records.length)empty(host,"Cadastre seu primeiro equipamento para lembrar os detalhes no próximo atendimento.");
}
async function cancelSchedule(request){
 if(!authenticated()||request.status!=="pending"||
   !window.confirm("Cancelar o registro antigo de "+fmtSchedule(request.preferred_at)+" (Curitiba)?"))return;
 try{
  await read(db.rpc("proxiti_customer_cancel_schedule",{p_id:request.id}));
  await reload("Registro antigo cancelado.");showView("schedule");
 }catch(e){notify(err(e),true);}
}
async function archiveDevice(device){
 if(!window.confirm("Arquivar "+device.label+"? O equipamento não será apagado permanentemente."))return;
 try{
  await read(db.rpc("proxiti_customer_save_device",{p_id:device.id,p_label:device.label,
   p_category:device.category,p_brand:device.brand,p_model:device.model,p_notes:device.notes,
   p_archived:true}));
  await reload("Equipamento arquivado.");
 }catch(e){notify(err(e),true);}
}
function renderSchedules(){
 const host=el("customer-schedule-list");host.replaceChildren();
 for(const request of dashboard.schedule||[]){
  const t=tickets().find(x=>x.id===request.ticket_id);
  const item=card("Chamado #"+(t?.reference??"—")+" · "+fmtSchedule(request.preferred_at)+" (Curitiba)",
   "Registro do formato antigo, só como histórico");
  item.append(badge(statuses[request.status]||request.status));
  if(request.note)item.append(make("small",request.note));
  if(request.status==="pending")item.append(button("Cancelar registro antigo",()=>void cancelSchedule(request)));
  host.append(item);
 }
 if(!(dashboard.schedule||[]).length&&!(dashboard.appointments||[]).length)
  empty(host,"Nenhum registro antigo. Os prazos atuais aparecem em cada chamado; remoto e visita só entram com horário e teto aprovados.");
 for(const appointment of dashboard.appointments||[]){
  const t=tickets().find(x=>x.id===appointment.ticket_id);
  const item=card("Registro antigo · chamado #"+(t?.reference??"—"),
   appointment.title+" · "+fmtSchedule(appointment.starts_at)+" (Curitiba)");
  item.append(badge(appointment.status==="confirmed"?"Confirmado":
   appointment.status==="done"?"Realizado":"Cancelado",appointment.status==="confirmed"));
  host.prepend(item);
 }
}
function renderPartners(){
 const dir=el("customer-partner-directory");dir.replaceChildren();
 /* Operação solo: sem diretório, preferência e "quem atende" só ocupam tela. */
 el("customer-preference-card").hidden=!partners.length;
 el("customer-directory-card").hidden=!partners.length;
 for(const person of partners){
  const item=card(person.name,person.headline||"Atendimento direto PROXITI");
  const specialties=Array.isArray(person.specialties)?person.specialties.join(" · "):"";
  if(specialties)item.append(make("small",specialties));
  item.append(badge("Suporte PROXITI com escalonamento humano"));
  dir.append(item);
 }
 if(!partners.length)empty(dir,"Seu atendimento é direto com a PROXITI, sem intermediários.");
 setOptions("customer-preference-ticket",openTickets(),"Escolha um chamado",t=>t.id,
  t=>"#"+t.reference+" · "+t.subject);
 setOptions("customer-preference-partner",partners,"Sem preferência registrada",p=>p.id,p=>p.name+
  (p.headline?" · "+p.headline:""));
 const rated=new Set((dashboard.ratings||[]).map(x=>x.ticket_id));
 const eligible=tickets().filter(t=>["resolved","closed"].includes(t.status)
   &&t.assigned_name&&!rated.has(t.id));
 setOptions("customer-rating-ticket",eligible,"Escolha um atendimento concluído",t=>t.id,
  t=>"#"+t.reference+" · "+t.subject);
 el("customer-rating-form").hidden=!eligible.length;
 const concluded=tickets().filter(t=>["resolved","closed"].includes(t.status));
 el("customer-rating-empty").hidden=!!eligible.length;
 el("customer-rating-empty").textContent=eligible.length?"":
  concluded.length&&concluded.every(t=>rated.has(t.id))?
   "Você já avaliou os atendimentos concluídos. Obrigado — nova avaliação só após outro atendimento ser resolvido ou encerrado.":
  concluded.length?
   "Há atendimento concluído, mas a avaliação ainda não liberou neste painel (falta o registro do responsável). Chame no WhatsApp (41) 8823-5598 citando o chamado.":
   "A avaliação só libera depois que um atendimento for marcado como resolvido ou encerrado — nunca durante o atendimento. Quando liberar, o chamado aparece aqui.";
}
function renderLinkChoices(){
 const rows=[];
 for(const storage of [window.localStorage,window.sessionStorage]){
  try{for(let i=0;i<storage.length;i++){const key=storage.key(i);
   if(!key?.startsWith("proxiti_ticket_"))continue;
   const id=key.slice("proxiti_ticket_".length),record=JSON.parse(storage.getItem(key)||"null");
   if(/^[0-9a-f-]{36}$/i.test(id)&&/^[a-f0-9]{64}$/i.test(record?.token||"")&&
     !tickets().some(t=>t.id===id)&&!rows.some(r=>r.id===id))
     rows.push({id,record});}}catch{}
 }
 setOptions("customer-link-ticket",rows,"Selecione um código local antigo",r=>r.id,
  r=>"Código local antigo · "+r.id.slice(0,8)+"… (não é um chamado atual)");
 const card=document.querySelector(".customer-link-card");
 if(card)card.hidden=!rows.length;
}
async function api(action,payload={}){
 if(!db||!user)throw new Error("Entre na sua conta novamente.");
 const {data:{session},error}=await db.auth.getSession();
 if(error||!session?.access_token||session.user.id!==user.id)
  throw new Error("Sua sessão expirou. Entre novamente.");
 const response=await fetch(cfg.url+"/functions/v1/proxiti-support",{
  method:"POST",headers:{"content-type":"application/json",apikey:cfg.publishableKey,
   Authorization:"Bearer "+session.access_token},
  body:JSON.stringify({action,...payload})
 });
 let body;try{body=await response.json();}catch{throw new Error("O servidor não respondeu corretamente.");}
 if(!response.ok)throw new Error(body.error||"Não foi possível concluir a solicitação.");
 return body;
}
async function reload(message=""){
 if(!db||!user)return;const id=++refreshId,uid=user.id;
 notify("Atualizando seu espaço…");
 try{
  const [a,b,c]=await Promise.all([read(db.rpc("proxiti_customer_dashboard")),
   read(db.rpc("proxiti_customer_partner_directory")),
   read(db.rpc("proxiti_customer_plan_state")).catch(()=>null)]);
  if(id!==refreshId||uid!==user?.id)return;
  dashboard=a;partners=Array.isArray(b)?b:[];planState=c;render();
  notify(message);void enrichOpenTickets();
 }catch(e){
  if(id!==refreshId)return;
  dashboard=null;
  showAccess("Não foi possível abrir sua área.",
   "O servidor não conseguiu carregar seus dados. Tente novamente ou use o chat sem login.");
 }
}
async function authorize(session){
 const uid=session?.user?.id;
 if(!uid){resetPrivate();return;}
 const id=++refreshId;
 let {data,error}=await db.auth.getUser();
 if(id!==refreshId)return;
 if(error||!data.user){
  /* Recarregar não pode derrubar uma sessão válida por erro transitório
     de rede/refresh: tenta renovar uma vez e só desloga se a renovação
     também falhar. RLS/RPC continuam validando o token no servidor. */
  const refreshed=await db.auth.refreshSession().catch(()=>({data:{session:null},error:true}));
  if(id!==refreshId)return;
  if(refreshed.data?.session?.user){
   ({data,error}=await db.auth.getUser());
   if(id!==refreshId)return;
   if(error||!data.user)data={user:refreshed.data.session.user};
  }else if(session.expires_at&&session.expires_at*1000>Date.now()+30000){
   data={user:session.user};
  }else{resetPrivate();return;}
 }
 user=data.user;
 if(!user.email_confirmed_at){
  showAccess("Falta confirmar seu e-mail para liberar sua área.",
   "Sua conta existe, mas o e-mail "+(user.email||"da conta")+
   " ainda não foi confirmado — é essa confirmação que libera a Minha PROXITI. "+
   "Enviamos um link para esse endereço: clique nele e depois toque em “Tentar novamente” aqui. "+
   "Não achou? Veja spam ou lixo eletrônico. Se não tiver recebido, chame no WhatsApp (41) 8823-5598 "+
   "ou use o chat sem login.");
  return;
 }
 try{
  const access=await read(db.rpc("proxiti_customer_access_status"));
  if(id!==refreshId||uid!==user?.id)return;
  if(!access.active){
   if(access.can_activate)showAccess("Ative sua área de cliente.",
    "Você já possui uma conta PROXITI. Para usar a Minha PROXITI com o mesmo acesso, confirme a Política de Privacidade abaixo.",true);
   else showAccess("Sua área de cliente está indisponível.",
    "Esta conta não está habilitada para a área de cliente. Use o chat sem login para solicitar ajuda.");
   return;
  }
 }catch(e){
  if(id!==refreshId)return;
  showAccess("Não foi possível verificar seu acesso.",
   "O servidor não respondeu corretamente. Tente novamente ou use o chat sem login.");
  return;
 }
 showArea("app");await reload();
 showView(view);
}
/* Anexo de evidência (etapa 6): print/foto é o coração do formato
   guiado. Upload direto do navegador para o bucket PRIVADO
   "ticket-evidence" do Supabase Storage, na pasta do dono
   ({user_id}/{ticket_id}/{timestamp}-{nome}), e exibição só por URL
   assinada de curta duração — nunca anexo público, nunca senha,
   código ou documento.
   Não há campo/RPC de anexo no servidor hoje, então a referência viaja
   na própria mensagem como marcador estruturado [evidencia:<caminho>],
   acrescentado só depois do upload confirmado e dentro do limite de
   2000 caracteres do account_reply. Quem lê a conversa crua (dashboard
   admin) vê o caminho e localiza o arquivo no Storage; o portal troca
   o marcador pela miniatura. Marcador digitado à mão é neutralizado no
   envio, e a exibição depende da RLS: caminho de outra pessoa não
   assina URL.
   Enquanto o bucket/RLS não existirem (pacote GPT da etapa 6), o upload
   falha e a tela diz isso com honestidade, sem enviar a mensagem pela
   metade: o caminho atual é o WhatsApp (41) 8823-5598. */
const EVIDENCE_BUCKET="ticket-evidence";
const EVIDENCE_MAX_BYTES=5*1024*1024;
const EVIDENCE_TYPES={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
const EVIDENCE_MARKER=/\[evidencia:([0-9a-f-]{36}\/[0-9a-f-]{36}\/[A-Za-z0-9][A-Za-z0-9._-]*)\]/gi;
const signedEvidence=new Map();
let messageEvidence=null,requestEvidence=null;
const formatBytes=bytes=>bytes>=1024*1024?
 (bytes/(1024*1024)).toFixed(1).replace(".",",")+" MB":
 Math.max(1,Math.round(bytes/1024))+" KB";
function evidenceBaseName(name){
 const base=String(name||"").replace(/\.[^.]*$/,"").normalize("NFD")
  .replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-")
  .replace(/^-+|-+$/g,"").slice(0,40);
 return base||"evidencia";
}
async function prepareEvidence(file){
 if(!EVIDENCE_TYPES[file?.type])
  throw new Error("Formato não aceito: envie JPG, PNG ou WebP — ou mande a imagem pelo WhatsApp (41) 8823-5598.");
 if(file.size>25*1024*1024)
  throw new Error("Esta imagem é grande demais para preparar aqui. Envie pelo WhatsApp (41) 8823-5598.");
 let bitmap=null;
 try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});}
 catch{try{bitmap=await createImageBitmap(file);}catch{/* cai para <img> */}}
 let source=bitmap,width=bitmap?.width,height=bitmap?.height,objectUrl="";
 if(!source){
  objectUrl=URL.createObjectURL(file);
  const img=new Image();img.src=objectUrl;
  try{await img.decode();}
  catch{URL.revokeObjectURL(objectUrl);
   throw new Error("Não foi possível ler esta imagem. Tente outra ou envie pelo WhatsApp (41) 8823-5598.");}
  source=img;width=img.naturalWidth;height=img.naturalHeight;
 }
 try{
  /* Foto JPEG sempre é recodificada: reduz para no máximo 1920px e
     apaga os metadados (EXIF, inclusive localização). Print PNG/WebP
     pequeno vai como está, para o texto continuar legível. */
  const recompress=file.type==="image/jpeg"||Math.max(width,height)>1920||
   file.size>1536*1024;
  if(!recompress){
   if(file.size>EVIDENCE_MAX_BYTES)
    throw new Error("A imagem passa de 5 MB. Envie pelo WhatsApp (41) 8823-5598.");
   return {blob:file,ext:EVIDENCE_TYPES[file.type],contentType:file.type};
  }
  const scale=Math.min(1,1920/Math.max(width,height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(width*scale));
  canvas.height=Math.max(1,Math.round(height*scale));
  canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);
  let blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",.87));
  let ext="webp",contentType="image/webp";
  if(!blob||blob.type!=="image/webp"){
   blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.87));
   ext="jpg";contentType="image/jpeg";
  }
  if(!blob)
   throw new Error("Não foi possível preparar esta imagem. Tente outra ou envie pelo WhatsApp (41) 8823-5598.");
  if(blob.size>EVIDENCE_MAX_BYTES)
   throw new Error("Mesmo reduzida, a imagem passa de 5 MB. Envie pelo WhatsApp (41) 8823-5598.");
  return {blob,ext,contentType};
 }finally{
  bitmap?.close?.();if(objectUrl)URL.revokeObjectURL(objectUrl);
 }
}
function makeEvidencePicker(ids){
 const input=el(ids.input),preview=el(ids.preview),img=el(ids.img),
  name=el(ids.name),status=el(ids.status);
 const picker={pending:null,
  setStatus(message,error=false){
   status.textContent=message;
   status.className="status"+(error?" error":message?" success":"");
  },
  clear(){
   if(picker.pending?.previewUrl)URL.revokeObjectURL(picker.pending.previewUrl);
   picker.pending=null;input.value="";preview.hidden=true;
   img.removeAttribute("src");name.textContent="";picker.setStatus("");
  }
 };
 el(ids.button).addEventListener("click",()=>{if(!busy)input.click();});
 el(ids.remove).addEventListener("click",()=>{if(!busy)picker.clear();});
 input.addEventListener("change",async()=>{
  const file=input.files?.[0];input.value="";if(!file||busy)return;
  picker.setStatus("Preparando a imagem…");
  try{
   const prepared=await prepareEvidence(file);
   if(picker.pending?.previewUrl)URL.revokeObjectURL(picker.pending.previewUrl);
   const previewUrl=URL.createObjectURL(prepared.blob);
   picker.pending={...prepared,baseName:evidenceBaseName(file.name),
    previewUrl,uploadedPath:""};
   img.src=previewUrl;
   name.textContent=file.name+" · "+formatBytes(prepared.blob.size);
   preview.hidden=false;
   picker.setStatus("Imagem pronta. Confira a prévia: não pode aparecer senha, código ou dado pessoal.");
  }catch(e){picker.setStatus(err(e),true);}
 });
 return picker;
}
function clearEvidencePickers(){
 messageEvidence?.clear();requestEvidence?.clear();signedEvidence.clear();
}
async function uploadEvidence(picker,ticketId){
 const pending=picker.pending;
 if(pending.uploadedPath)return pending.uploadedPath;
 const path=user.id+"/"+ticketId+"/"+Date.now()+"-"+pending.baseName+"."+pending.ext;
 const {error}=await db.storage.from(EVIDENCE_BUCKET)
  .upload(path,pending.blob,{contentType:pending.contentType,upsert:false});
 if(error)throw error;
 pending.uploadedPath=path;return path;
}
function evidenceUnavailable(error){
 const text=((error?.statusCode||"")+" "+(error?.code||"")+" "+
  (error?.message||"")).toLowerCase();
 return /bucket not found|nosuchbucket|404|403|row-level security|permission|not authorized|unauthorized/.test(text);
}
function evidenceMessage(text,path){
 const suffix="\n\nEvidência anexada: [evidencia:"+path+"]";
 const clean=String(text||"").replace(/\[evidencia:/gi,"[evidencia :").trim();
 if(!clean)return suffix.trim();
 return clean.slice(0,2000-suffix.length)+suffix;
}
function evidenceFigure(path){
 const figure=make("figure",undefined,"customer-evidence");
 const caption=make("figcaption","Carregando evidência…");
 figure.append(caption);
 void (async()=>{
  try{
   if(!db)throw new Error("sem sessão");
   const cached=signedEvidence.get(path);
   let url=cached&&cached.expires>Date.now()+60000?cached.url:"";
   if(!url){
    const {data,error}=await db.storage.from(EVIDENCE_BUCKET)
     .createSignedUrl(path,3600);
    if(error||!data?.signedUrl)throw error||new Error("sem URL assinada");
    url=data.signedUrl;
    signedEvidence.set(path,{url,expires:Date.now()+3600*1000});
   }
   const link=make("a",undefined,"customer-evidence-link");
   link.href=url;link.target="_blank";link.rel="noopener noreferrer";
   const img=make("img");
   img.src=url;img.loading="lazy";
   img.alt="Evidência anexada ao chamado. Toque para ampliar.";
   link.append(img);figure.replaceChildren(link);
  }catch{
   caption.textContent="Evidência anexada — não foi possível exibir agora. "+
    "Ela fica guardada no chamado; se precisar, envie também pelo WhatsApp (41) 8823-5598.";
  }
 })();
 return figure;
}
function bubble(m){
 const item=make("div",undefined,"customer-bubble"+(m.sender_kind==="customer"?" mine":""));
 item.append(make("small",(m.sender_kind==="customer"?"Você":m.sender_kind==="muse"?"Assistente PROXITI — resposta automática":"PROXITI")+" · "+fmt(m.created_at)));
 const body=String(m.body||"");
 EVIDENCE_MARKER.lastIndex=0;
 const paths=[...body.matchAll(EVIDENCE_MARKER)].map(match=>match[1]);
 const text=body.replace(EVIDENCE_MARKER,"")
  .replace(/\[pagamento-declarado:[^\]]*\]/g,"")
  .replace(/\n{3,}/g,"\n\n").trim();
 if(text||!paths.length)item.append(make("div",text));
 for(const path of paths)item.append(evidenceFigure(path));
 return item;
}
async function loadConversation(){
 const id=activeTicket,uid=user?.id;if(!id||!uid||view!=="tickets"||document.hidden)return;
 try{
  const result=await api("account_conversation",{ticket_id:id});
  if(activeTicket!==id||user?.id!==uid)return;
  conversationMessages=result.messages||[];
  const known=tickets().find(t=>t.id===id);
  if(known&&result.ticket?.status&&result.ticket.status!=="new")
   known.status=result.ticket.status;
  ticketSummaries.set(id,{messages:conversationMessages,
   quotes:ticketSummaries.get(id)?.quotes||currentQuotes||[]});
  if(known)renderTicketState(known);
  const host=el("customer-thread");host.replaceChildren(...conversationMessages.map(bubble));
  /* O estado do pagamento sai das declarações da conversa: se as
     propostas já estão na tela, re-renderiza com o estado certo. */
  if(currentQuotes)renderQuotes(currentQuotes);
  host.scrollTop=host.scrollHeight;
  el("customer-message-form").hidden=result.ticket?.status==="closed";
  notify("Histórico atualizado.",false,"customer-thread-status");
 }catch(e){if(activeTicket===id)notify(err(e),true,"customer-thread-status");}
}
function startPolling(){stopPolling();ticketPolling=setInterval(()=>void loadConversation(),12000);}
async function openTicket(id){
 const t=tickets().find(x=>x.id===id);if(!t||!authenticated())return;
 activeTicket=id;conversationMessages=[];currentQuotes=null;
 messageEvidence?.clear();showView("tickets");
 el("customer-ticket-detail").hidden=false;
 el("customer-ticket-detail-title").textContent="Chamado #"+t.reference+" · "+t.subject;
 el("customer-thread").replaceChildren(make("p","Consultando a conversa…","customer-empty"));
 el("customer-detail-quotes").replaceChildren();renderTicketState(t);
 el("customer-ticket-detail").scrollIntoView({behavior:"smooth",block:"start"});
 el("customer-ticket-detail-title").focus({preventScroll:true});
 await Promise.all([loadConversation(),loadQuotes(true)]);startPolling();
}
async function loadQuotes(force=false){
 const id=activeTicket,uid=user?.id;if(!id||!uid)return;
 if(!force&&Date.now()-(quotesAt.get(id)||0)<180000)return;
 quotesAt.set(id,Date.now());
 try{
  const result=await api("account_quotes",{ticket_id:id});
  if(activeTicket!==id||user?.id!==uid)return;
  currentQuotes=result.quotes||[];
  ticketSummaries.set(id,{messages:ticketSummaries.get(id)?.messages||conversationMessages,
   quotes:currentQuotes});
  renderQuotes(currentQuotes);
  const known=tickets().find(t=>t.id===id);if(known)renderTicketState(known);
 }catch(e){
  if(activeTicket===id)empty(el("customer-detail-quotes"),
    "Não conseguimos atualizar as propostas: "+err(e));
 }
}
function renderQuotes(quotes){
 const host=el("customer-detail-quotes");host.replaceChildren();
 host.append(make("h2","Propostas deste atendimento"));
 if(!quotes.length){host.append(make("p",
  "Nenhuma proposta emitida. Você pode continuar a conversa sem contratar nada agora.",
  "customer-empty"));return;}
 for(const q of quotes){
  const expired=q.status==="issued"&&q.valid_until<new Date().toISOString().slice(0,10);
  const item=card("Proposta #"+q.reference,"Validade: "+(q.valid_until?
   new Date(q.valid_until+"T12:00:00").toLocaleDateString("pt-BR"):"A confirmar"));
  item.append(badge(expired?"Prazo encerrado":statuses[q.status]||q.status,q.status==="accepted"));
  const list=make("ul",undefined,"customer-quote-items");
  for(const entry of q.items||[]){
   const line=make("li");line.append(make("strong",entry.title),
    make("span",entry.quantity+" × "+money(entry.unit_price_cents)+
      " · Subtotal: "+money(entry.subtotal_cents)));
   if(entry.scope)line.append(make("p",entry.scope));list.append(line);
  }
  item.append(list,make("strong","Total: "+money(q.total_cents),"customer-quote-total"));
  if(q.client_notes)item.append(make("p",q.client_notes));
  if(expired)item.append(make("p","Peça uma proposta atualizada antes de aceitar."));
  if(q.status==="issued"&&!expired){
   const label=make("label",undefined,"customer-quote-check"),check=make("input");
   check.type="checkbox";label.append(check,make("span",
    "Li o escopo, o preço e as condições desta proposta e confirmo minha decisão."));
   const actions=make("div",undefined,"record-actions");
   actions.append(button("Aceitar proposta",()=>void decide(q,"accepted",check)),
    button("Recusar proposta",()=>void decide(q,"declined",check)));
   item.append(label,actions,make("p",
    "As respostas são publicadas no portal; acompanhe o andamento por aqui. Sua decisão fica registrada neste chamado e o próximo passo aparece aqui. Dúvida antes de decidir? Responda na conversa acima ou chame no WhatsApp (41) 8823-5598.",
    "customer-email-note"));
  }
  if(q.status==="accepted"){
   const rec=window.PROXITI_OPERACAO?.acceptanceRecord(q,dashboard?.account);
   if(rec)item.append(make("p","Aceite registrado: "+money(rec.totalCents)+
    (rec.acceptedAt?" em "+fmt(rec.acceptedAt):"")+" · responsável: "+
    rec.responsible+". Registro imutável e auditável.","customer-acceptance-record"));
  }
  if(q.status==="accepted")item.append(paymentPanel(q));
  host.append(item);
 }
}
async function decide(q,decision,check){
 if(!authenticated()||!activeTicket)return;
 if(!check.checked){notify("Confirme que leu a proposta antes de responder.",true);check.focus();return;}
 if(!window.confirm((decision==="accepted"?"Aceitar":"Recusar")+" a proposta #"+q.reference+
  " de "+money(q.total_cents)+"? A resposta será registrada, sem efetuar pagamento."))return;
 const ticket=activeTicket;
 try{
  await api("account_quote_decision",{ticket_id:ticket,quote_id:q.id,decision,confirmed:true});
  if(activeTicket===ticket){quotesAt.delete(ticket);
   await Promise.all([loadConversation(),loadQuotes(true)]);render();}
  notify(decision==="accepted"?
   "Proposta aceita. As instruções de pagamento estão logo abaixo dela — nenhum pagamento foi feito ainda. Acompanhe o andamento por aqui.":
   "Sua decisão foi registrada neste chamado. O próximo passo aparece aqui.");
 }catch(e){quotesAt.delete(ticket);notify(err(e),true);await loadQuotes(true);}
}
async function useSession(event,session){
 if(event==="PASSWORD_RECOVERY"){recovery=true;cleanAuthUrl();showArea("auth");formMode("reset");return;}
 if(event==="SIGNED_OUT"){resetPrivate();return;}
 /* Voltou do link do e-mail com sessão: entra e tira o token da URL. */
 if(session?.user&&(authReturn.hasSession||authReturn.code||authReturn.error))cleanAuthUrl();
 if(event==="TOKEN_REFRESHED"&&user?.id===session?.user?.id)return;
 if(session?.user)await authorize(session);
 else{
  resetPrivate();
  /* Link expirado, já usado ou inválido: caminho claro para pedir outro
     ou entrar com senha, em vez de uma tela de login muda. */
  if(authReturn.error&&!authReturnHandled){
   authReturnHandled=true;cleanAuthUrl();showAuthLinkProblem();
  }
 }
}
let busySubmit=null;
function setBusy(value,submitter=null){
 busy=value;
 const panel=el("customer-auth-panel");
 if(panel)panel.setAttribute("aria-busy",String(value));
 const app=el("customer-app");
 if(app)app.setAttribute("aria-busy",String(value));
 if(value&&submitter){
  busySubmit=submitter;
  busySubmit.dataset.originalLabel=busySubmit.textContent;
  busySubmit.textContent="Aguarde…";
 }else if(!value&&busySubmit){
  busySubmit.textContent=busySubmit.dataset.originalLabel||busySubmit.textContent;
  delete busySubmit.dataset.originalLabel;
  busySubmit=null;
 }
 for(const node of document.querySelectorAll(".customer-form button[type=submit],.customer-attach-button"))node.disabled=value;
 syncProfileSave();
}
for(const toggle of document.querySelectorAll("[data-password-toggle]")){
 toggle.addEventListener("click",()=>{
  const input=el(toggle.dataset.passwordToggle);
  const show=input.type==="password";
  input.type=show?"text":"password";
  toggle.textContent=show?"Ocultar":"Mostrar";
  toggle.setAttribute("aria-pressed",String(show));
  toggle.setAttribute("aria-label",show?"Ocultar senha":"Mostrar senha");
  input.focus({preventScroll:true});
 });
}
for(const input of document.querySelectorAll("#customer-auth input")){
 input.addEventListener("input",()=>{
  if(input.id==="customer-signup-privacy")return;
  input.removeAttribute("aria-invalid");
 });
}
const signupPrivacy=el("customer-signup-privacy");
const signupPrivacyError=el("customer-signup-privacy-error");
const syncSignupPrivacyValidity=attempted=>{
 const invalid=attempted&&!signupPrivacy.checked;
 signupPrivacy.setAttribute("aria-invalid",String(invalid));
 if(signupPrivacyError)signupPrivacyError.hidden=!invalid;
};
signupPrivacy.addEventListener("invalid",()=>syncSignupPrivacyValidity(true));
signupPrivacy.addEventListener("change",()=>syncSignupPrivacyValidity(false));
syncSignupPrivacyValidity(false);
el("customer-show-login").addEventListener("click",()=>formMode("login",true));
el("customer-show-signup").addEventListener("click",()=>formMode("signup",true));
el("customer-signup-password").addEventListener("input",updatePasswordHints);
updatePasswordHints();
el("customer-forgot").addEventListener("click",()=>formMode("forgot",true));
for(const back of document.querySelectorAll("[data-customer-back]"))back.addEventListener("click",()=>formMode("login",true));
el("customer-login-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!db||!event.currentTarget.reportValidity())return;
 setBusy(true,event.submitter);
 const email=el("customer-login-email").value.trim().toLowerCase();
 try{
  const {error}=await db.auth.signInWithPassword({email,
    password:el("customer-login-password").value});
  if(error)throw error;
  el("customer-login-password").value="";
 }catch(e){
  if(emailConfirmationPending(e))showEmailConfirmation(email);
  else notify("Não foi possível entrar. Confira seus dados ou recupere a senha.",true,"customer-auth-status");
 }
 finally{setBusy(false);}
});
el("customer-resend-confirmation").addEventListener("click",async()=>{
 if(busy||!db)return;
 const email=(pendingConfirmationEmail||el("customer-login-email").value.trim()).toLowerCase();
 if(!email){notify("Informe seu e-mail para reenviar o link de confirmação.",true,"customer-auth-status");return;}
 setBusy(true);
 try{
  const {error}=await db.auth.resend({type:"signup",email,
   options:{emailRedirectTo:"https://proxiti.com.br/minha-proxiti/"}});
  if(error)throw error;
  notify("Se a conta ainda aguarda confirmação, enviamos um novo link para "+email+
   ". Veja também spam ou lixo eletrônico.",false,"customer-auth-status");
 }catch{
  notify("Não foi possível reenviar agora. Aguarde alguns minutos e tente de novo, ou chame no WhatsApp (41) 8823-5598.",
   true,"customer-auth-status");
 }finally{setBusy(false);}
});
el("customer-signup-form").addEventListener("submit",async event=>{
 event.preventDefault();const form=event.currentTarget;
 if(busy||!db||!form.reportValidity())return;
 const password=el("customer-signup-password").value;
 if(!validCustomerPassword(password)||password!==el("customer-signup-confirm").value){
  el("customer-signup-confirm").setAttribute("aria-invalid","true");
  notify("A senha deve ter de 10 a 72 caracteres, com letra, número e símbolo, e as duas senhas precisam coincidir.",
   true,"customer-auth-status");el("customer-signup-confirm").focus();return;
 }
 setBusy(true,event.submitter);
 const email=el("customer-signup-email").value.trim().toLowerCase();
 try{
  const register=async payload=>{
   const response=await fetch(cfg.url+"/functions/v1/proxiti-support",{
    method:"POST",headers:{"content-type":"application/json",apikey:cfg.publishableKey},
    body:JSON.stringify(payload)
   });
   let result;try{result=await response.json();}
   catch{throw new Error("O servidor não respondeu corretamente.");}
   return {response,result};
  };
  const payload={action:"customer_register",name:el("customer-signup-name").value.trim(),
   email,password,privacy_accepted:el("customer-signup-privacy").checked,
   privacy_accepted_at:new Date().toISOString(),
   privacy_policy_version:PRIVACY_POLICY_VERSION,
   company_website:el("customer-signup-company-website").value};
  let {response,result}=await register(payload);
  if(response.status===400||response.status===422){
   /* Servidor ainda sem os campos novos pode recusá-los: tenta uma única
      vez no formato antigo. O aceite marcado continua no payload. */
   const legacy={...payload};
   delete legacy.privacy_accepted_at;delete legacy.privacy_policy_version;
   ({response,result}=await register(legacy));
  }
  if(response.status===409){
   el("customer-signup-password").value="";
   el("customer-signup-confirm").value="";
   formMode("login");el("customer-login-email").value=email;
   notify("Este e-mail já pode estar cadastrado na PROXITI. Entre com a senha da conta existente e ative sua área de cliente. Se esqueceu a senha, use Recuperar acesso.",
    true,"customer-auth-status");
   return;
  }
  if(!response.ok||!result?.ok)
   throw new Error(result?.error||"Cadastro não confirmado. Tente novamente.");
  el("customer-signup-password").value="";
  el("customer-signup-confirm").value="";
  if(result.email_confirmation_required||result.confirmation_required||
     result.login_ready===false){
   /* Conta criada, mas sem sessão: falta clicar no link do e-mail. */
   form.reset();showEmailConfirmation(email,true);return;
  }
  const {data:login,error:loginError}=await db.auth.signInWithPassword({email,password});
  if(loginError||!login?.session){
   if(emailConfirmationPending(loginError)){
    form.reset();showEmailConfirmation(email,true);return;
   }
   formMode("login");el("customer-login-email").value=email;
   notify("Conta criada. Entre com o e-mail e a senha que acabou de escolher.",
     false,"customer-auth-status");return;
  }
  form.reset();
  await authorize(login.session);
  notify("Sua conta está pronta! Você já pode pedir suporte e organizar seus equipamentos.");
 }catch(error){
  notify("Não foi possível criar sua conta: "+err(error),true,"customer-auth-status");
 }finally{setBusy(false);}
});
el("customer-recovery-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!db||!event.currentTarget.reportValidity())return;
 setBusy(true,event.submitter);
 try{
  const {error}=await db.auth.resetPasswordForEmail(
   el("customer-recovery-email").value.trim(),
   {redirectTo:"https://proxiti.com.br/minha-proxiti/"});
  if(error)throw error;
  notify("Se houver uma conta para este e-mail, as instruções serão enviadas.",
   false,"customer-auth-status");
 }catch{notify("Não foi possível solicitar recuperação agora.",true,"customer-auth-status");}
 finally{setBusy(false);}
});
el("customer-reset-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!db||!recovery||!event.currentTarget.reportValidity())return;
 const password=el("customer-reset-password").value;
 if(!validCustomerPassword(password)||password!==el("customer-reset-confirm").value){
  notify("Use entre 10 e 72 caracteres com letra, número e símbolo, e confirme a mesma senha.",true,"customer-auth-status");return;}
 setBusy(true);
 try{
  const {error}=await db.auth.updateUser({password});if(error)throw error;
  recovery=false;await db.auth.signOut();formMode("login");
  notify("Senha alterada. Entre com sua nova senha.",false,"customer-auth-status");
  history.replaceState(null,"",location.pathname);
 }catch(e){notify(err(e),true,"customer-auth-status");}
 finally{setBusy(false);}
});
el("customer-activate-form").addEventListener("submit",async event=>{
 event.preventDefault();
 if(busy||!db||!user||!event.currentTarget.reportValidity())return;
 setBusy(true);
 try{
  const result=await read(db.rpc("proxiti_customer_activate",{p_privacy_accepted:true}));
  if(!result.ok)throw new Error("Não foi possível ativar sua área.");
  const {data,error}=await db.auth.getSession();
  if(error)throw error;
  await authorize(data.session);
 }catch(e){
  notify("Não foi possível ativar sua área: "+err(e),true,"customer-verify-status");
 }finally{setBusy(false);}
});
el("customer-verify-retry").addEventListener("click",async()=>{
 try{
  const {data,error}=await db.auth.refreshSession();
  if(error)throw error;
  await authorize(data.session);
 }catch{
  showAccess("Não foi possível verificar seu acesso.",
   "Tente novamente ou use o chat sem login para solicitar ajuda.");
 }
});
for(const id of ["customer-logout","customer-verify-logout"])
 el(id).addEventListener("click",async()=>{await db?.auth.signOut();resetPrivate();formMode("login");});
for(const button of document.querySelectorAll("[data-customer-view]"))
 button.addEventListener("click",()=>showView(button.dataset.customerView,true));
el("customer-nav-tools")?.addEventListener("click",()=>{showView("home",false);requestAnimationFrame(()=>requestAnimationFrame(()=>{const tools=el("customer-tools");if(!tools)return;tools.hidden=false;tools.classList.add("is-highlighted");tools.scrollIntoView({behavior:"smooth",block:"start"});el("customer-tools-title")?.focus({preventScroll:true});setTimeout(()=>tools.classList.remove("is-highlighted"),2400)}));});
for(const button of document.querySelectorAll("[data-open-customer-request]"))
 button.addEventListener("click",formRequest);
for(const button of document.querySelectorAll("[data-customer-shortcut]"))
 button.addEventListener("click",()=>showView(button.dataset.customerShortcut,true));
for(const button of document.querySelectorAll("[data-home-target]"))
 button.addEventListener("click",()=>{
  showView("home",false);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   const target=button.dataset.homeTarget==="tools"?el("customer-tools"):el("customer-operation-title");
   target?.scrollIntoView({behavior:"smooth",block:"start"});
   (button.dataset.homeTarget==="tools"?el("customer-tools-title"):target)?.focus({preventScroll:true});
  }));
 });
for(const button of document.querySelectorAll("[data-ticket-filter]"))
 button.addEventListener("click",()=>{ticketFilter=button.dataset.ticketFilter;render();});
for(const metric of document.querySelectorAll("[data-metric-view]")){
 const go=()=>{
  const target=metric.dataset.metricView;
  if(target==="open"){ticketFilter="open";render();showView("tickets",true);}
  else if(target==="tickets"){ticketFilter="all";render();showView("tickets",true);}
  else showView(target,true);
 };
 metric.addEventListener("click",go);
 metric.addEventListener("keydown",event=>{
  if(event.key==="Enter"||event.key===" "){event.preventDefault();go();}
 });
}
el("customer-refresh").addEventListener("click",()=>void reload("Dados atualizados."));
el("customer-close-ticket").addEventListener("click",()=>{
 activeTicket=null;stopPolling();messageEvidence?.clear();
 el("customer-ticket-detail").hidden=true;
 el("customer-thread").replaceChildren();el("customer-detail-quotes").replaceChildren();
 el("customer-tickets-title").focus({preventScroll:true});
});
el("customer-link-ticket-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!event.currentTarget.reportValidity())return;
 const id=el("customer-link-ticket").value;let token=null;
 for(const store of [window.localStorage,window.sessionStorage]){
  try{token=JSON.parse(store.getItem("proxiti_ticket_"+id)||"null")?.token||token;}catch{}
 }
 if(!/^[a-f0-9]{64}$/i.test(token||"")){notify("A chave da conversa não está neste navegador.",true);return;}
 setBusy(true);
 try{
  await read(db.rpc("proxiti_customer_link_ticket",{p_ticket:id,p_access_token:token}));
  await reload("Conversa vinculada à sua conta.");showView("tickets");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
el("customer-link-discard")?.addEventListener("click",()=>{
 const id=el("customer-link-ticket").value;
 if(!id){notify("Selecione um código local antigo para descartar.",true);return;}
 if(!window.confirm("Descartar este código local antigo sem vincular? Isso não apaga chamado nem conta; só remove a chave guardada neste navegador."))return;
 for(const store of [window.localStorage,window.sessionStorage])
  try{store.removeItem("proxiti_ticket_"+id);}catch{}
 renderLinkChoices();notify("Código local antigo descartado deste navegador.");
});
el("customer-device-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!event.currentTarget.reportValidity())return;
 setBusy(true);
 try{
  await read(db.rpc("proxiti_customer_save_device",{
   p_id:el("customer-device-id").value||null,
   p_label:el("customer-device-label").value,p_category:el("customer-device-category").value,
   p_brand:el("customer-device-brand").value,p_model:el("customer-device-model").value,
   p_notes:el("customer-device-notes").value,p_archived:false}));
  event.currentTarget.reset();el("customer-device-id").value="";
  el("customer-device-advanced").open=false;el("customer-device-create").open=false;
  await reload("Equipamento salvo.");showView("equipment");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
el("customer-device-clear").addEventListener("click",()=>{
 el("customer-device-form").reset();el("customer-device-id").value="";
 el("customer-device-advanced").open=false;
});
el("customer-preference-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!event.currentTarget.reportValidity())return;
 setBusy(true);
 try{
  await read(db.rpc("proxiti_customer_set_partner",{
   p_ticket:el("customer-preference-ticket").value,
   p_partner:el("customer-preference-partner").value||null}));
  await reload("Preferência registrada. A preferência ficou registrada para o atendimento.");
  showView("professionals");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
el("customer-rating-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!event.currentTarget.reportValidity())return;
 const ratingTicket=tickets().find(t=>t.id===el("customer-rating-ticket").value);
 if(!ratingTicket||!["resolved","closed"].includes(ratingTicket.status)){
  notify("A avaliação só libera depois que o atendimento for resolvido ou encerrado.",true);return;}
 setBusy(true);
 try{
  await read(db.rpc("proxiti_customer_rate",{
   p_ticket:el("customer-rating-ticket").value,
   p_stars:Number(el("customer-rating-stars").value),
   p_comment:el("customer-rating-comment").value}));
  event.currentTarget.reset();await reload("Avaliação registrada. Obrigado por ajudar a melhorar o atendimento.");
  showView("professionals");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
function profileSnapshot(){
 return ["customer-profile-name","customer-profile-phone","customer-profile-city","customer-profile-channel"]
  .map(id=>el(id).value).join("\u001f");
}
function syncProfileSave(){
 const save=el("customer-profile-save"),hint=el("customer-profile-save-hint");
 if(!save||!hint)return;
 profileDirty=!!profileBaseline&&profileSnapshot()!==profileBaseline;
 save.disabled=busy||!profileDirty;
 hint.textContent=profileDirty?"Alterações ainda não salvas.":"Nenhuma alteração para salvar.";
}
for(const id of ["customer-profile-name","customer-profile-phone","customer-profile-city","customer-profile-channel"])
 el(id).addEventListener("input",syncProfileSave);
el("customer-profile-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!event.currentTarget.reportValidity())return;
 setBusy(true);
 try{
  await read(db.rpc("proxiti_customer_update",{
   p_name:el("customer-profile-name").value,p_phone:el("customer-profile-phone").value,
   p_city:el("customer-profile-city").value,p_channel:el("customer-profile-channel").value}));
  profileDirty=false;await reload("Seu perfil foi atualizado.");profileBaseline=profileSnapshot();syncProfileSave();showView("profile");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
el("customer-profile-password").addEventListener("click",async()=>{
 if(!user?.email)return;
 try{
  const {error}=await db.auth.resetPasswordForEmail(user.email,
   {redirectTo:"https://proxiti.com.br/minha-proxiti/"});
  if(error)throw error;notify("Confira seu e-mail para alterar a senha.");
 }catch(e){notify("Não foi possível enviar o link de recuperação.",true);}
});
/* Seus dados (etapa 8): exportar é real e acontece no navegador, a
   partir do que o portal já carrega (dashboard) mais a conversa e as
   propostas de cada chamado. Nenhum servidor novo, nenhum envio.
   Excluir conta de verdade exige servidor/admin, então o botão não
   finge exclusão imediata: registra a solicitação num chamado, com
   prazo declarado, para a PROXITI confirmar e executar (pacote GPT
   da etapa 8 para a exclusão no servidor). */
const DELETE_SUBJECT="Solicitação de exclusão da minha conta e dos meus dados";
function scrubSecrets(value){
 if(Array.isArray(value))return value.map(scrubSecrets);
 if(value&&typeof value==="object"){
  const clean={};
  for(const [key,item] of Object.entries(value))
   if(!/token|secret|password|senha/i.test(key))clean[key]=scrubSecrets(item);
  return clean;
 }
 return value;
}
async function collectExport(){
 const chamados=[];
 for(const t of tickets()){
  notify("Preparando sua cópia: chamado #"+t.reference+"…",false,"customer-data-status");
  const entry={...scrubSecrets(t),mensagens:[],propostas:[]};
  try{
   const conversation=await api("account_conversation",{ticket_id:t.id});
   entry.mensagens=scrubSecrets(conversation.messages||[]);
  }catch{entry.mensagens_erro="Não foi possível carregar as mensagens deste chamado agora.";}
  try{
   const quotes=await api("account_quotes",{ticket_id:t.id});
   entry.propostas=scrubSecrets(quotes.quotes||[]);
  }catch{entry.propostas_erro="Não foi possível carregar as propostas deste chamado agora.";}
  chamados.push(entry);
 }
 return scrubSecrets({
  exportado_em:new Date().toISOString(),
  conta:{email:user.email||"",perfil:dashboard.account||{}},
  chamados,
  equipamentos:dashboard.devices||[],
  avaliacoes:dashboard.ratings||[],
  registros_antigos:{agendamentos:dashboard.schedule||[],
   compromissos:dashboard.appointments||[]}});
}
function downloadFile(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type}));
 const link=document.createElement("a");
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),4000);
}
const exportStamp=()=>new Date().toISOString().slice(0,10);
async function exportData(format){
 if(busy||!authenticated())return;
 setBusy(true);
 try{
  const data=await collectExport();
  if(format==="json"){
   downloadFile("proxiti-meus-dados-"+exportStamp()+".json",
    JSON.stringify(data,null,2),"application/json");
  }else{
   const cell=value=>'"'+String(value??"").replace(/"/g,'""')+'"';
   const rows=[["tipo","chamado","assunto","situacao","data","autor","texto"]];
   for(const t of data.chamados){
    rows.push(["chamado",t.reference,t.subject,statuses[t.status]||t.status||"",
     t.created_at||"","",""]);
    for(const m of t.mensagens||[])
     rows.push(["mensagem",t.reference,t.subject,"",m.created_at||"",
      m.sender_kind==="customer"?"Você":m.sender_kind==="muse"?"Assistente PROXITI — resposta automática":"PROXITI",m.body||""]);
   }
   downloadFile("proxiti-chamados-e-mensagens-"+exportStamp()+".csv",
    "\ufeff"+rows.map(row=>row.map(cell).join(";")).join("\r\n"),"text/csv;charset=utf-8");
  }
  notify("Cópia gerada e baixada. Guarde o arquivo em lugar seguro: ele tem o histórico do seu atendimento.",
   false,"customer-data-status");
 }catch(e){notify(err(e),true,"customer-data-status");}
 finally{setBusy(false);}
}
el("customer-export-json").addEventListener("click",()=>void exportData("json"));
el("customer-export-csv").addEventListener("click",()=>void exportData("csv"));
el("customer-delete-request").addEventListener("click",async()=>{
 if(busy||!authenticated())return;
 const existing=tickets().find(t=>t.subject===DELETE_SUBJECT&&
  !["closed","resolved"].includes(t.status));
 if(existing){
  notify("Sua solicitação de exclusão já está registrada no chamado #"+existing.reference+
   ". A PROXITI confirma com você por lá e apaga a conta e os dados em até 15 dias, "+
   "salvo o que a lei obriga a guardar.",false,"customer-data-status");
  showView("tickets");void openTicket(existing.id);return;
 }
 const typed=window.prompt("Confirmação forte: digite EXCLUIR para solicitar a exclusão da conta. Nada é apagado agora; a PROXITI confirma com você antes.");
 if(!window.PROXITI_OPERACAO?.deletionConfirmed(typed,"conta")){
  notify("Pedido não registrado: a confirmação forte não foi digitada.",true,"customer-data-status");return;}
 if(!window.confirm("Solicitar a exclusão da sua conta e dos seus dados?\n\n"+
  "A exclusão não é imediata: o pedido fica registrado num chamado, a PROXITI confirma "+
  "com você e apaga a conta e os dados em até 15 dias, salvo o que a lei obriga a guardar "+
  "(por exemplo, registros de pagamento).\n\nSe ainda não baixou a cópia dos seus dados, "+
  "cancele e baixe primeiro."))return;
 setBusy(true);
 try{
  const r=await api("account_open",{
   subject:DELETE_SUBJECT,
   description:"Solicito a exclusão da minha conta ("+(user.email||"")+") e dos meus dados "+
    "pessoais, conforme a Política de Privacidade. Pedido registrado pelo portal em "+
    new Date().toLocaleString("pt-BR",{timeZone:SCHEDULE_TZ})+" (Curitiba). "+
    "Sei que a exclusão não é imediata: aguardo a confirmação da PROXITI neste chamado "+
    "e a conclusão em até 15 dias, salvo retenção exigida por lei.",
   modality:"remote", /* valor existente esperado pelo servidor; sem sessão */
   device_id:null,privacy_accepted:true});
  if(!r.id)throw new Error("O servidor não confirmou o registro da solicitação.");
  try{localStorage.setItem("proxiti_ticket_"+r.id,JSON.stringify({token:r.access_token}));}catch{}
  await reload("Solicitação de exclusão registrada no chamado #"+r.reference+
   ". A PROXITI confirma com você por lá; prazo de até 15 dias, salvo retenção legal.");
  showView("tickets");void openTicket(r.id);
 }catch(e){notify(err(e),true,"customer-data-status");}
 finally{setBusy(false);}
});
messageEvidence=makeEvidencePicker({input:"customer-attach-input",
 button:"customer-attach-button",preview:"customer-attach-preview",
 img:"customer-attach-img",name:"customer-attach-name",
 remove:"customer-attach-remove",status:"customer-attach-status"});
el("customer-message-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!activeTicket)return;
 const ticket=activeTicket,msg=el("customer-message").value.trim();
 if(!msg&&!messageEvidence.pending){
  notify("Escreva uma mensagem ou anexe um print/foto.",true,"customer-thread-status");
  el("customer-message").focus();return;
 }
 setBusy(true);
 try{
  let body=msg.replace(/\[evidencia:/gi,"[evidencia :")
   .replace(/\[pagamento-declarado:/gi,"[pagamento-declarado :");
  if(messageEvidence.pending){
   messageEvidence.setStatus("Enviando a evidência…");
   let path;
   try{path=await uploadEvidence(messageEvidence,ticket);}
   catch(e){
    /* Sem bucket/RLS ainda, nada sai pela metade: texto e prévia ficam
       na tela e o caminho honesto é o WhatsApp. */
    messageEvidence.setStatus(evidenceUnavailable(e)?
     "O envio de anexo não está disponível para esta conta; nenhum arquivo foi enviado. Envie a imagem pelo WhatsApp (41) 8823-5598 — ou remova o anexo e envie só o texto.":
     "Não foi possível enviar a evidência agora, então nada foi enviado. Tente de novo ou envie a imagem pelo WhatsApp (41) 8823-5598.",true);
    return;
   }
   body=evidenceMessage(msg,path);
  }
  await api("account_reply",{ticket_id:ticket,message:body});
  el("customer-message").value="";messageEvidence.clear();
  await loadConversation();render();
  notify("Mensagem enviada e registrada neste chamado. Dono do próximo passo agora: PROXITI. A resposta fica registrada neste chamado.");
 }catch(e){
  if(messageEvidence.pending)
   messageEvidence.setStatus("A evidência subiu, mas a mensagem não foi registrada. Toque em Enviar mensagem de novo — não precisa anexar outra vez.",true);
  notify(err(e),true);
 }finally{setBusy(false);}
});
const requestForm=document.createElement("form");
requestForm.id="customer-request-form";requestForm.className="customer-form";
/* Sem escolha de modalidade: o formato é guiado e assíncrono. O campo
   modality continua no payload com o valor já existente ("remote") porque
   o servidor o espera; ele não significa sessão nem acesso à máquina. */
requestForm.innerHTML='<h2 tabindex="-1">Vamos registrar o próximo passo.</h2><p>Suporte para cliente cadastrado, 24h, todos os dias: a IA orienta o simples na hora; o humano confirma pelo nível do caso, decide e executa com horário e teto aprovados. Não envie senha ou código sem necessidade; Remoto desde R$ 129, visita em Curitiba desde R$ 199 e urgência desde R$ 299/h mediante disponibilidade e confirmação prévia; execução só com horário e teto aprovados.</p><label for="customer-request-type">Tipo do chamado<select id="customer-request-type" required><option value="triagem">Primeira conversa gratuita — registro na hora</option><option value="duvida">Suporte técnico — confirmação humana pelo nível do caso</option><option value="diagnostico">Diagnóstico de organização (R$ 149)</option><option value="organizacao">Organização em 14 dias (R$ 899 até 5 pessoas · R$ 1.499 até 12)</option><option value="acompanhamento">Essencial mensal contratado (R$ 399/mês)</option><option value="outro">Outro — primeira resposta e verificação de encaixe</option></select></label><label for="customer-request-level">Nível do caso<select id="customer-request-level" required><option value="agora">Agora — empresa parada, conta sob ataque ou acesso essencial perdido</option><option value="hoje">Hoje — pessoa ou área impedida, cliente esperando ou prazo vencendo</option><option value="pode_esperar" selected>Pode esperar — dúvida, melhoria ou instalação planejada</option></select></label><p id="customer-request-forecast" class="customer-request-forecast" aria-live="polite"></p><label for="customer-request-subject">Como podemos ajudar?<input id="customer-request-subject" minlength="4" maxlength="160" required placeholder="Ex.: Wi-Fi caindo ou acessos de quem saiu"></label><label for="customer-request-device">Equipamento (opcional)<select id="customer-request-device"><option value="">Nenhum equipamento específico</option></select></label><label for="customer-request-description">Conte o caso<textarea id="customer-request-description" minlength="8" maxlength="2000" rows="5" required placeholder="Conte o problema, equipamento e o que já tentou. Sem senha, código ou dado sensível desnecessário."></textarea></label><div class="customer-attach"><input id="customer-request-attach-input" type="file" accept="image/jpeg,image/png,image/webp" hidden><button type="button" id="customer-request-attach-button" class="secondary customer-attach-button">Anexar print ou foto (opcional)</button><p class="customer-attach-help">A evidência é conferida pela PROXITI. Não envie senha, código ou documento; oculte dados pessoais no print. JPG, PNG ou WebP — foto grande é reduzida aqui mesmo, sem a localização. Se o envio de anexo não estiver disponível para sua conta, o chamado é aberto normalmente e você envia a imagem pelo WhatsApp (41) 8823-5598.</p><div id="customer-request-attach-preview" class="customer-attach-preview" hidden><img id="customer-request-attach-img" alt="Prévia da imagem que será anexada"><span id="customer-request-attach-name"></span><button type="button" id="customer-request-attach-remove" class="text-button">Remover</button></div><p id="customer-request-attach-status" class="status" aria-live="polite"></p></div><p class="customer-email-note">As respostas são publicadas no portal; acompanhe o andamento por aqui. Depois de enviar, acompanhe a resposta aqui no portal (o chamado mostra dono e previsão). Contato direto pelo WhatsApp (41) 8823-5598.</p><label class="check" for="customer-request-privacy"><input id="customer-request-privacy" type="checkbox" required><span>Li a Política de Privacidade e autorizo o uso dos dados para este chamado.</span></label><div class="record-actions"><button class="primary" type="submit">Enviar chamado</button><button class="secondary" id="customer-request-cancel" type="button">Cancelar</button></div>';
const requestSection=make("section",undefined,"customer-card");requestSection.id="customer-request-dialog";
requestSection.hidden=true;requestSection.append(requestForm);
el("customer-ticket-list").before(requestSection);
requestEvidence=makeEvidencePicker({input:"customer-request-attach-input",
 button:"customer-request-attach-button",preview:"customer-request-attach-preview",
 img:"customer-request-attach-img",name:"customer-request-attach-name",
 remove:"customer-request-attach-remove",status:"customer-request-attach-status"});
function updateRequestForecast(){
 const type=REQUEST_TYPES[el("customer-request-type").value]||REQUEST_TYPES.triagem;
 const level=CONFIRMATION_LEVELS[el("customer-request-level").value]||CONFIRMATION_LEVELS.pode_esperar;
 const stage=STAGES[type.stage];
 el("customer-request-forecast").textContent="Previsão antes de enviar: "+
  type.forecast+"; nível "+level.label+": "+level.forecast+
  ". Confirmação não é resolução; remoto e visita só com horário e teto aprovados. "+
  "Dono do próximo passo depois do envio: PROXITI. Etapa: "+stage.label+" · "+stage.price+
  (type.stage==="acompanhamento"?
   ". Se você ainda não contratou o Essencial, este chamado começa como primeira conversa gratuita e nada é cobrado sem proposta e contrato.":
   ". Serviço pago só entra com proposta e contrato; a primeira conversa não cobra nada.");
 return {type,stage,level};
}
el("customer-request-type").addEventListener("change",updateRequestForecast);
el("customer-request-level").addEventListener("change",updateRequestForecast);
updateRequestForecast();
el("customer-request-cancel").addEventListener("click",()=>{
 const returnToPlans=requestOriginView==="home"||["diagnostico","organizacao"].includes(el("customer-request-type").value);
 setRequestMode(false);requestForm.reset();requestEvidence.clear();updateRequestForecast();
 if(returnToPlans){
  showView("home");
  el("customer-plans")?.scrollIntoView({behavior:"instant",block:"start"});
 }else{
  el("customer-current-view").textContent="Meus atendimentos";
 }
 (returnToPlans?el("customer-operation-title"):requestOpener||el("customer-new-ticket"))?.focus?.({preventScroll:true});
 requestOriginView="tickets";});
requestForm.addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!requestForm.reportValidity())return;
 setBusy(true);
 try{
  const device=(dashboard?.devices||[]).find(d=>d.id===el("customer-request-device").value);
  const deviceNote=device?"\n\nEquipamento: "+device.label+" ("+
   ({notebook:"Notebook",desktop:"Desktop",router:"Roteador",network:"Equipamento de rede",
     printer:"Impressora",phone:"Celular",other:"Outro"}[device.category]||"Equipamento")+")":"";
  const {type,stage,level}=updateRequestForecast();
  const typeNote="Tipo: "+type.label+"\nNível: "+level.label+"\nEtapa: "+stage.label+" · "+stage.price+
   "\nPrevisão combinada no envio: "+type.forecast+"; "+level.forecast+
   ". Confirmação não é resolução. Dono do próximo passo: PROXITI.\n\n";
  const description=el("customer-request-description").value;
  const r=await api("account_open",{
   subject:el("customer-request-subject").value,
   description:(typeNote+description).slice(0,2000-deviceNote.length)+deviceNote,
   modality:"remote", /* valor existente esperado pelo servidor; sem sessão */
   device_id:device?.id||null,
   privacy_accepted:el("customer-request-privacy").checked});
  if(!r.id||!/^[a-f0-9]{64}$/i.test(r.access_token||""))
    throw new Error("O servidor não confirmou a criação do chamado.");
  try{localStorage.setItem("proxiti_ticket_"+r.id,JSON.stringify({
    token:r.access_token,savedAt:Date.now()}));}catch{}
  /* O anexo sobe depois que o chamado existe (o caminho leva o id dele)
     e entra como primeira mensagem da conversa. Se o bucket ainda não
     estiver liberado, o chamado não é punido: abre igual e a tela diz
     o caminho atual, sem prometer o que não está ligado. */
  let attachNote="";
  if(requestEvidence.pending){
   try{
    requestEvidence.setStatus("Enviando a evidência…");
    const path=await uploadEvidence(requestEvidence,r.id);
    await api("account_reply",{ticket_id:r.id,message:evidenceMessage("",path)});
    attachNote=" Evidência anexada ao chamado.";
   }catch(e){
    attachNote=(evidenceUnavailable(e)?
     " O envio de anexo não está disponível para esta conta: envie a imagem pelo WhatsApp (41) 8823-5598 citando o chamado #":
     " Não foi possível anexar a imagem agora: envie pelo WhatsApp (41) 8823-5598 citando o chamado #")+
     r.reference+".";
   }
  }
  requestForm.reset();requestEvidence.clear();setRequestMode(false);updateRequestForecast();
  await reload("Chamado #"+r.reference+" registrado ("+type.label+", nível "+level.label+"). Dono do próximo passo: PROXITI; "+level.forecast+". Confirmação não é resolução."+attachNote+" Acompanhe por aqui ou pelo WhatsApp (41) 8823-5598.");
  showView("tickets");void openTicket(r.id);
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
if(!cfg?.url||!cfg?.publishableKey||!window.supabase?.createClient){
 cleanAuthUrl();formMode("login");notify("Área do cliente indisponível no momento. O chat sem login continua aberto.",true,"customer-auth-status");
 return;
}
try{db=window.supabase.createClient(cfg.url,cfg.publishableKey,{
 /* flowType implícito de propósito: o link do e-mail precisa funcionar
    mesmo aberto em outro aparelho/navegador (pediu no computador, abriu
    no celular). PKCE amarraria o link ao navegador que pediu. */
 auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,
  flowType:"implicit",storage:window.localStorage,
  storageKey:"proxiti-customer-session"}});
}catch{
 cleanAuthUrl();formMode("login");notify("Não foi possível iniciar o acesso. Use o chat sem login.",true,"customer-auth-status");return;
}
db.auth.onAuthStateChange((event,session)=>queueMicrotask(()=>void useSession(event,session)));
formMode("login");
/* Bootstrap explícito: recarregar restaura a sessão persistida mesmo se
   INITIAL_SESSION atrasar; authorize() trata refresh transitório. */
void db.auth.getSession().then(({data})=>{
 if(data?.session?.user&&!user)void authorize(data.session);
 else if(!user)clearSessionRestoring();
}).catch(()=>{if(!user)clearSessionRestoring();});
setTimeout(()=>{if(!user)clearSessionRestoring();},2500);
if(authReturn.hasSession||authReturn.code)
 notify("Confirmando seu link de acesso…",false,"customer-auth-status");
/* Retorno com ?code= (se o fluxo um dia mudar para PKCE): troca o código
   por sessão; se não der, é o mesmo caminho do link expirado. */
if(authReturn.code&&!authReturn.error){
 void (async()=>{
  try{
   const {data}=await db.auth.getSession();
   if(data?.session){cleanAuthUrl();return;}
   const {error}=await db.auth.exchangeCodeForSession(authReturn.code);
   if(error)throw error;
   cleanAuthUrl();
  }catch{
   if(!authReturnHandled){
    authReturnHandled=true;cleanAuthUrl();showAuthLinkProblem();
   }
  }
 })();
}
})();
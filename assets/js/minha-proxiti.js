(()=>{
"use strict";
const el=id=>document.getElementById(id),cfg=window.PROXITI_SUPPORT;
const safe=(x,n=300)=>String(x??"").slice(0,n);
const make=(tag,value,cls)=>{const n=document.createElement(tag);
 if(value!==undefined&&value!==null)n.textContent=String(value);
 if(cls)n.className=cls;return n;};
const statuses={new:"Novo",triage:"Em triagem",in_progress:"Em atendimento",
 waiting_customer:"Aguardando sua resposta",resolved:"Resolvido",closed:"Encerrado",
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
 for(const node of el("customer-password-rules").querySelectorAll("[data-password-rule]"))
  node.classList.toggle("is-met",checks[node.dataset.passwordRule]===true);
}
const err=error=>safe(error?.message||"Não foi possível concluir a operação.",220);
/* Privacidade e confirmação de e-mail (etapa 3): o cadastro envia o aceite
   com data/hora e a versão da política para o servidor gravar (LGPD). Se o
   servidor antigo recusar os campos novos, o cadastro tenta uma vez sem
   eles — o aceite marcado (privacy_accepted) continua obrigatório.
   Confirmação de e-mail: o cliente aceita os dois mundos. Com sessão,
   entra direto; sem sessão (confirmação pendente), orienta a clicar no
   link enviado e oferece reenvio, sem travar quem já tinha conta. */
const PRIVACY_POLICY_VERSION="2026-12-21";
const emailConfirmationPending=error=>error?.code==="email_not_confirmed"||
 /email not confirmed/i.test(error?.message||"");
let pendingConfirmationEmail="";
function showEmailConfirmation(email,created=false){
 pendingConfirmationEmail=email||pendingConfirmationEmail;
 formMode("login");setLoginMethod("password");
 if(pendingConfirmationEmail)el("customer-login-email").value=pendingConfirmationEmail;
 el("customer-resend-confirmation").hidden=false;
 notify((created?"Conta criada! Falta confirmar seu e-mail":"Seu e-mail ainda não foi confirmado")+
  (pendingConfirmationEmail?": enviamos um link para "+pendingConfirmationEmail:"")+
  ". Clique nele e depois entre aqui. Não achou? Veja spam ou lixo eletrônico.",
  false,"customer-auth-status");
}
/* Entrar sem senha (etapa 5): magic link por e-mail (signInWithOtp) só
   para conta que já existe (shouldCreateUser:false) — e-mail desconhecido
   NÃO cria conta e a resposta na tela é a mesma, para não vazar se a
   conta existe. O retorno do link chega no hash (fluxo implícito, que
   funciona mesmo abrindo o e-mail em outro aparelho) ou, se um dia o
   fluxo mudar, com ?code=. Capturamos isso ANTES de criar o cliente do
   Supabase: ele consome o hash sozinho (detectSessionInUrl) e dispara
   SIGNED_IN; aqui guardamos o erro (link expirado/usado) e limpamos a
   URL depois, para o token não ficar na barra de endereço/histórico.
   Depende do e-mail chegar: enquanto o provedor transacional da etapa 4
   não estiver ligado, o remetente é o e-mail embutido do Supabase, que
   é de teste e limitado — por isso nenhum texto promete entrega. */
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
function showMagicLinkProblem(){
 formMode("login");setLoginMethod("magic");
 notify("Este link de acesso expirou ou já foi usado. Peça um link novo abaixo ou entre com a sua senha. Se o e-mail não chegar, veja spam ou lixo eletrônico — ou chame no WhatsApp (41) 8823-5598.",
  true,"customer-auth-status");
}
/* Agendamento realista (etapa 2): operação solo. Turno Festval 13h–21h50
   seg/ter/qui/sáb/dom; folgas qua/sex. Janelas oferecidas, sempre no
   horário de Curitiba: dias de turno 8h–12h, folgas 8h–18h. Fora disso
   (madrugada, turno, noite) não é agendamento — urgência vai pelo WhatsApp.
   O pedido é SOLICITAÇÃO: o Humberto confirma depois, sem reserva garantida.
   A mesma regra precisa valer no servidor (RPC proxiti_customer_schedule);
   pacote SQL pendente de execução via GPT. */
const SCHEDULE_TZ="America/Sao_Paulo",SCHEDULE_MAX_DAYS=60;
let scheduleSlot=null;
const spParts=value=>{
 const parts=new Intl.DateTimeFormat("en-US",{timeZone:SCHEDULE_TZ,year:"numeric",
  month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",
  weekday:"short"}).formatToParts(value);
 const get=type=>parts.find(p=>p.type===type)?.value;
 return {year:+get("year"),month:+get("month"),day:+get("day"),
  hour:+get("hour")%24,minute:+get("minute"),
  weekday:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(get("weekday"))};
};
const spDateTime=(year,month,day,hour)=>{
 const target=Date.UTC(year,month-1,day,hour,0);let utc=target;
 for(let i=0;i<2;i++){const p=spParts(new Date(utc));
  utc+=target-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute);}
 return new Date(utc);
};
const scheduleWindow=weekday=>(weekday===3||weekday===5)?
 {start:8,end:18,label:"8h às 18h"}:{start:8,end:12,label:"8h às 12h"};
const fmtSchedule=value=>value?new Date(value).toLocaleString("pt-BR",
 {dateStyle:"short",timeStyle:"short",timeZone:SCHEDULE_TZ}):"A confirmar";
function scheduleError(at){
 if(!at||Number.isNaN(at.getTime()))
  return "Escolha um dia e toque em um horário para enviar a solicitação.";
 const now=Date.now();
 if(at.getTime()<=now)return "Esse horário já passou. Escolha um horário futuro.";
 if(at.getTime()-now>SCHEDULE_MAX_DAYS*86400000)
  return "Escolha um horário nos próximos "+SCHEDULE_MAX_DAYS+" dias.";
 const p=spParts(at),w=scheduleWindow(p.weekday);
 if(p.hour<w.start||p.hour>=w.end)
  return "Fora da janela de atendimento desse dia ("+w.label+
   ", horário de Curitiba). Para urgência, chame no WhatsApp (41) 8823-5598.";
 return "";
}
function renderScheduleSlots(){
 const host=el("customer-schedule-slots"),hint=el("customer-schedule-window");
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(el("customer-schedule-date").value||"");
 host.replaceChildren();
 if(!match){scheduleSlot=null;
  hint.textContent="Escolha um dia para ver os horários que dá para solicitar.";return;}
 const year=+match[1],month=+match[2],day=+match[3];
 const weekday=new Date(Date.UTC(year,month-1,day)).getUTCDay(),w=scheduleWindow(weekday);
 const names=["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
 hint.textContent="Nesse dia ("+names[weekday]+") dá para solicitar das "+w.label+
  " (horário de Curitiba). É uma solicitação: o Humberto confirma depois.";
 let available=0;
 for(let hour=w.start;hour<w.end;hour++){
  const at=spDateTime(year,month,day,hour),slot=make("button",hour+"h");
  slot.type="button";slot.dataset.scheduleHour=String(hour);
  slot.setAttribute("aria-pressed",String(scheduleSlot?.getTime()===at.getTime()));
  slot.setAttribute("aria-label","Solicitar às "+hour+"h");
  if(scheduleError(at))slot.disabled=true;else available++;
  slot.addEventListener("click",()=>{scheduleSlot=at;
   el("customer-schedule-status").textContent="";
   for(const other of host.querySelectorAll("button"))
    other.setAttribute("aria-pressed",String(other===slot));});
  host.append(slot);
 }
 if(scheduleSlot&&scheduleError(scheduleSlot))scheduleSlot=null;
 if(!available)hint.textContent+=" Os horários desse dia já passaram — escolha outro dia.";
}
function initSchedulePicker(){
 const input=el("customer-schedule-date"),today=spParts(new Date());
 const iso=(y,m,d)=>y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0");
 input.min=iso(today.year,today.month,today.day);
 const limit=new Date(Date.UTC(today.year,today.month-1,today.day+SCHEDULE_MAX_DAYS));
 input.max=iso(limit.getUTCFullYear(),limit.getUTCMonth()+1,limit.getUTCDate());
 /* Primeiro dia com horário solicitável, para não abrir num dia morto. */
 for(let offset=0;offset<=7;offset++){
  const date=new Date(Date.UTC(today.year,today.month-1,today.day+offset));
  const w=scheduleWindow(date.getUTCDay());
  const first=spDateTime(date.getUTCFullYear(),date.getUTCMonth()+1,
   date.getUTCDate(),w.end-1);
  if(!scheduleError(first)){
   input.value=iso(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate());break;}
 }
 scheduleSlot=null;renderScheduleSlots();
}
let db=null,user=null,dashboard=null,partners=[],view="home",activeTicket=null,ticketFilter="all",
 refreshId=0,busy=false,recovery=false,loginMethod="password",quotesAt=new Map(),ticketPolling=null;
const authenticated=()=>!!user&&!!dashboard&&!!db;
function notify(message,error=false,target="customer-app-status"){
 const n=el(target);n.textContent=message;n.className="status"+(error?" error":message?" success":"");
}
function formMode(mode){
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
 applyLoginMethod(sliding);
 el("customer-recovery-form").hidden=mode!=="forgot";
 el("customer-reset-form").hidden=mode!=="reset";
 for(const [key,id] of [["login","customer-show-login"],["signup","customer-show-signup"]]){
  el(id).classList.toggle("active",key===mode);
  el(id).setAttribute("aria-pressed",String(key===mode));
 }
 notify(" ",false,"customer-auth-status");
}
function applyLoginMethod(sliding){
 el("customer-login-form").hidden=!sliding||loginMethod!=="password";
 el("customer-magic-form").hidden=!sliding||loginMethod!=="magic";
 for(const [key,id] of [["password","customer-login-with-password"],
  ["magic","customer-login-without-password"]]){
  el(id).classList.toggle("active",key===loginMethod);
  el(id).setAttribute("aria-pressed",String(key===loginMethod));
 }
}
function setLoginMethod(method){
 loginMethod=method==="magic"?"magic":"password";
 /* O e-mail digitado num modo aparece no outro: ninguém redigita. */
 const from=el(loginMethod==="magic"?"customer-login-email":"customer-magic-email");
 const to=el(loginMethod==="magic"?"customer-magic-email":"customer-login-email");
 if(from.value.trim()&&!to.value.trim())to.value=from.value.trim();
 const mode=el("customer-auth-panel").dataset.authMode;
 applyLoginMethod(mode==="login"||mode==="signup");
}
function showArea(area){
 el("customer-auth").hidden=area!=="auth";
 el("customer-verify").hidden=area!=="verify";
 el("customer-app").hidden=area!=="app";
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
 for(const id of ["customer-ticket-list","customer-home-tickets","customer-device-list",
 "customer-schedule-list","customer-partner-directory","customer-thread","customer-detail-quotes"])
  el(id).replaceChildren();
 el("customer-ticket-detail").hidden=true;notify("");
 el("customer-welcome").textContent="Cliente PROXITI";
 el("customer-sidebar-avatar").textContent="P";
 el("customer-email").textContent="";
 el("customer-home-first-name").textContent="você";
 for(const id of ["customer-metric-tickets","customer-metric-open","customer-metric-equipment"])
  el(id).textContent="0";
 showArea("auth");
}
function showView(next){
 if(!authenticated()||!["home","tickets","equipment","schedule","professionals","profile"].includes(next))return;
 view=next;
 el("customer-current-view").textContent={home:"Minha página",tickets:"Meus atendimentos",
  equipment:"Meus equipamentos",schedule:"Agendamentos",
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
 window.scrollTo({top:0,behavior:"instant"});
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
function formRequest(){
 if(!authenticated())return;
 populateRequestDevices();
 showView("tickets");el("customer-request-dialog").hidden=false;
 el("customer-request-dialog").scrollIntoView({behavior:"smooth",block:"start"});
 el("customer-request-subject").focus();
}
function renderHome(){
 const account=dashboard.account||{},all=tickets(),open=openTickets(),devices=(dashboard.devices||[]).length;
 el("customer-home-first-name").textContent=String(account.display_name||"").trim().split(/\s+/)[0]||"você";
 el("customer-metric-tickets").textContent=String(all.length);
 el("customer-metric-open").textContent=String(open.length);
 el("customer-metric-equipment").textContent=String(devices);
 el("customer-metric-tickets-note").textContent=all.length===0?
  "Seu histórico de suporte":all.length===1?"1 solicitação registrada":"Solicitações registradas";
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
 if(!all.length)empty(recent,"Quando solicitar suporte, seus atendimentos aparecerão aqui.");
 const rank=t=>t.status==="waiting_customer"?0:t.status==="in_progress"?1:t.status==="triage"?2:3;
 const priority=[...open].sort((a,b)=>rank(a)-rank(b)||
  ((Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0)))[0];
 if(priority){
  const justRegistered=priority.status==="new";
  title.firstChild.textContent=justRegistered?"Seu pedido está registrado. ":
   priority.status==="waiting_customer"?"O atendimento aguarda você. ":"Seu suporte continua. ";
  accent.textContent=justRegistered?"Acompanhe o próximo passo.":"Acompanhe cada etapa.";
  description.textContent=justRegistered?
   "Sua solicitação está registrada. Você pode acompanhar o histórico e a resposta do atendimento.":
   open.length===1?
    "Você tem um atendimento em andamento. Acompanhe a conversa e os próximos passos.":
    "Seus atendimentos estão organizados. Acompanhe o histórico e as respostas do atendimento.";
  heroAction.firstChild.textContent="Ver meus atendimentos ";
  heroAction.onclick=()=>showView("tickets");
  nextStatus.textContent=priority.status==="waiting_customer"?
   "SUA RESPOSTA É O PRÓXIMO PASSO":priority.status==="new"?
   "CHAMADO REGISTRADO":priority.status==="triage"?
   "EM TRIAGEM":"ATENDIMENTO EM ANDAMENTO";
  const reference=priority.reference?"Chamado #"+priority.reference:"Seu atendimento";
  nextDescription.textContent=priority.status==="waiting_customer"?
   reference+" aguarda sua resposta. Abra a conversa para continuar.":
   priority.status==="new"?
    reference+" foi registrado. Acompanhe a conversa e as atualizações do atendimento.":
    reference+" · "+(statuses[priority.status]||"Em acompanhamento")+
    ". Acompanhe a conversa e as orientações do atendimento.";
  nextAction.firstChild.textContent=priority.status==="waiting_customer"?
   "Responder ao atendimento ":"Ver atendimento ";
  nextAction.onclick=()=>void openTicket(priority.id);
 }else{
  title.firstChild.textContent="Precisou de ajuda? ";
  accent.textContent="A gente cuida do próximo passo.";
  description.textContent="Descreva o problema e acompanhe seu atendimento por aqui.";
  heroAction.firstChild.textContent="Solicitar suporte ";
  heroAction.onclick=formRequest;
  nextStatus.textContent=devices?"SEUS EQUIPAMENTOS":"ORGANIZE SEU ESPAÇO";
  nextDescription.textContent=devices?
   "Seus equipamentos continuam disponíveis. Consulte-os para revisar os dados antes de pedir suporte.":
   "Cadastre seu equipamento para reunir os detalhes que ajudam no próximo atendimento.";
  nextAction.firstChild.textContent=devices?"Ver equipamentos ":"Cadastrar equipamento ";
  nextAction.onclick=()=>{
   showView("equipment");
   if(!devices)el("customer-device-label").focus();
  };
 }
}
function render(){
 if(!authenticated())return;
 const account=dashboard.account||{};
 el("customer-welcome").textContent=account.display_name||"Cliente PROXITI";
 el("customer-sidebar-avatar").textContent=String(account.display_name||"P").trim().charAt(0).toLocaleUpperCase("pt-BR")||"P";
 el("customer-email").textContent=user.email||"";
 el("customer-profile-name").value=account.display_name||"";
 el("customer-profile-email").value=user.email||"";
 el("customer-profile-phone").value=account.phone||"";
 el("customer-profile-city").value=account.city||"";
 el("customer-profile-channel").value=account.preferred_channel||"email";
 renderHome();
 const list=el("customer-ticket-list");list.replaceChildren();
 const visible=tickets().filter(t=>ticketFilter==="all"?true:
  ticketFilter==="open"?!["closed","resolved"].includes(t.status):
  ticketFilter==="waiting"?t.status==="waiting_customer":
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
 else el("customer-ticket-detail-title").textContent="Chamado #"+active.reference+" · "+active.subject;
 renderDevices();renderSchedules();renderPartners();renderLinkChoices();populateRequestDevices();
}
function ticketCard(t,compact=false){
 const item=card("#"+t.reference+" · "+t.subject,fmt(t.created_at));
 item.append(badge(statuses[t.status]||t.status,["resolved","closed"].includes(t.status)));
 if(t.assigned_name)item.append(make("small","Responsável pelo atendimento: "+t.assigned_name));
 const actions=make("div",undefined,"record-actions");
 actions.append(button("Abrir atendimento",()=>void openTicket(t.id)));
 item.append(actions);if(compact)item.classList.add("compact");return item;
}
function renderDevices(){
 const host=el("customer-device-list");host.replaceChildren();
 const records=dashboard.devices||[];
 for(const device of records){
  const item=card(device.label,[device.category,device.brand,device.model].filter(Boolean).join(" · "));
  if(device.notes)item.append(make("small",device.notes));
  const actions=make("div",undefined,"record-actions");
  actions.append(button("Editar",()=>{
   el("customer-device-id").value=device.id;
   for(const field of ["label","category","brand","model","notes"])
    el("customer-device-"+field).value=device[field]||"";
   showView("equipment");el("customer-device-label").focus();
  }));
  actions.append(button("Arquivar",()=>void archiveDevice(device)));
  item.append(actions);host.append(item);
 }
 if(!records.length)empty(host,"Cadastre seu primeiro equipamento para lembrar os detalhes no próximo atendimento.");
}
async function cancelSchedule(request){
 if(!authenticated()||request.status!=="pending"||
   !window.confirm("Cancelar a solicitação de horário para "+fmtSchedule(request.preferred_at)+" (Curitiba)?"))return;
 try{
  await read(db.rpc("proxiti_customer_cancel_schedule",{p_id:request.id}));
  await reload("Solicitação de horário cancelada.");showView("schedule");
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
    request.modality==="remote"?"Atendimento remoto":"Atendimento presencial");
  item.append(badge(statuses[request.status]||request.status));
  if(request.note)item.append(make("small",request.note));
  if(request.status==="pending")item.append(button("Cancelar solicitação de horário",()=>void cancelSchedule(request)));
  host.append(item);
 }
 if(!(dashboard.schedule||[]).length)empty(host,"Nenhum horário solicitado. Quando solicitar, o Humberto confirma depois — não é reserva garantida.");
 for(const appointment of dashboard.appointments||[]){
  const t=tickets().find(x=>x.id===appointment.ticket_id);
  const item=card("Agendamento confirmado · chamado #"+(t?.reference??"—"),
    appointment.title+" · "+fmtSchedule(appointment.starts_at)+" (Curitiba) · "+
    (appointment.modality==="remote"?"Remoto":"Presencial"));
  item.append(badge(appointment.status==="confirmed"?"Confirmado":
    appointment.status==="done"?"Realizado":"Cancelado",appointment.status==="confirmed"));
  host.prepend(item);
 }
 setOptions("customer-schedule-ticket",openTickets(),"Escolha o chamado",t=>t.id,
  t=>"#"+t.reference+" · "+t.subject);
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
  item.append(badge([person.remote?"Remoto":null,person.on_site?"Presencial":null].filter(Boolean).join(" e ")));
  dir.append(item);
 }
 if(!partners.length)empty(dir,"Seu atendimento é direto com o Humberto, sem intermediários.");
 setOptions("customer-preference-ticket",openTickets(),"Escolha um chamado",t=>t.id,
  t=>"#"+t.reference+" · "+t.subject);
 setOptions("customer-preference-partner",partners,"Sem preferência registrada",p=>p.id,p=>p.name+
  (p.headline?" · "+p.headline:""));
 const rated=new Set((dashboard.ratings||[]).map(x=>x.ticket_id));
 setOptions("customer-rating-ticket",tickets().filter(t=>["resolved","closed"].includes(t.status)
   &&t.assigned_name&&!rated.has(t.id)),"Escolha um atendimento concluído",t=>t.id,
  t=>"#"+t.reference+" · "+t.subject);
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
 setOptions("customer-link-ticket",rows,"Selecione uma conversa salva",r=>r.id,
  r=>"Conversa do navegador · "+r.id.slice(0,8)+"…");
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
  const [a,b]=await Promise.all([read(db.rpc("proxiti_customer_dashboard")),
   read(db.rpc("proxiti_customer_partner_directory"))]);
  if(id!==refreshId||uid!==user?.id)return;
  dashboard=a;partners=Array.isArray(b)?b:[];render();
  notify(message);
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
 const {data,error}=await db.auth.getUser();
 if(id!==refreshId)return;
 if(error||!data.user){resetPrivate();return;}
 user=data.user;
 if(!user.email_confirmed_at){
  showAccess("Confirme seu e-mail para entrar.",
   "Enviamos um link de confirmação para o e-mail da conta. Clique nele e entre de novo. "+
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
function bubble(m){
 const item=make("div",undefined,"customer-bubble"+(m.sender_kind==="customer"?" mine":""));
 item.append(make("small",(m.sender_kind==="customer"?"Você":"Humberto · PROXITI")+" · "+fmt(m.created_at)),
  make("div",m.body));return item;
}
async function loadConversation(){
 const id=activeTicket,uid=user?.id;if(!id||!uid||view!=="tickets"||document.hidden)return;
 try{
  const result=await api("account_conversation",{ticket_id:id});
  if(activeTicket!==id||user?.id!==uid)return;
  const host=el("customer-thread");host.replaceChildren(...(result.messages||[]).map(bubble));
  host.scrollTop=host.scrollHeight;
  el("customer-message-form").hidden=result.ticket?.status==="closed";
  notify("Histórico atualizado.",false,"customer-thread-status");
 }catch(e){if(activeTicket===id)notify(err(e),true,"customer-thread-status");}
}
function startPolling(){stopPolling();ticketPolling=setInterval(()=>void loadConversation(),12000);}
async function openTicket(id){
 const t=tickets().find(x=>x.id===id);if(!t||!authenticated())return;
 activeTicket=id;showView("tickets");
 el("customer-ticket-detail").hidden=false;
 el("customer-ticket-detail-title").textContent="Chamado #"+t.reference+" · "+t.subject;
 el("customer-thread").replaceChildren(make("p","Consultando a conversa…","customer-empty"));
 el("customer-detail-quotes").replaceChildren();
 el("customer-ticket-detail").scrollIntoView({behavior:"smooth",block:"start"});
 await Promise.all([loadConversation(),loadQuotes(true)]);startPolling();
}
async function loadQuotes(force=false){
 const id=activeTicket,uid=user?.id;if(!id||!uid)return;
 if(!force&&Date.now()-(quotesAt.get(id)||0)<180000)return;
 quotesAt.set(id,Date.now());
 try{
  const result=await api("account_quotes",{ticket_id:id});
  if(activeTicket!==id||user?.id!==uid)return;
  renderQuotes(result.quotes||[]);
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
   item.append(label,actions);
  }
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
  if(activeTicket===ticket){quotesAt.delete(ticket);await loadQuotes(true);}
  notify("Sua decisão foi registrada. O atendimento poderá acompanhar pelo chamado.");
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
   authReturnHandled=true;cleanAuthUrl();showMagicLinkProblem();
  }
 }
}
function setBusy(value){busy=value;for(const node of document.querySelectorAll(".customer-form button[type=submit]"))node.disabled=value;}
el("customer-show-login").addEventListener("click",()=>formMode("login"));
el("customer-show-signup").addEventListener("click",()=>formMode("signup"));
el("customer-signup-password").addEventListener("input",updatePasswordHints);
updatePasswordHints();
el("customer-forgot").addEventListener("click",()=>formMode("forgot"));
document.querySelector("[data-customer-back]").addEventListener("click",()=>formMode("login"));
el("customer-login-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!db||!event.currentTarget.reportValidity())return;
 setBusy(true);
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
el("customer-login-with-password").addEventListener("click",()=>{
 setLoginMethod("password");notify(" ",false,"customer-auth-status");});
el("customer-login-without-password").addEventListener("click",()=>{
 setLoginMethod("magic");notify(" ",false,"customer-auth-status");});
el("customer-magic-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!db||!event.currentTarget.reportValidity())return;
 const email=el("customer-magic-email").value.trim().toLowerCase();
 el("customer-login-email").value=email;
 setBusy(true);
 try{
  const {error}=await db.auth.signInWithOtp({email,
   options:{emailRedirectTo:"https://proxiti.com.br/minha-proxiti/",
    shouldCreateUser:false}});
  /* Com shouldCreateUser:false, e-mail sem conta volta como erro
     otp_disabled ("Signups not allowed for otp"). A resposta na tela é
     idêntica à de sucesso, para não vazar se a conta existe. */
  if(error&&error.code!=="otp_disabled"&&
     !/signups not allowed/i.test(error.message||""))throw error;
  notify("Se este e-mail tiver conta na PROXITI, enviamos um link para entrar. Ele pode demorar alguns minutos — veja também spam ou lixo eletrônico. O link vale por pouco tempo e só funciona uma vez; se expirar, peça outro ou entre com a sua senha.",
   false,"customer-auth-status");
 }catch(e){
  const rate=e?.status===429||/rate|too many/i.test((e?.code||"")+" "+(e?.message||""));
  notify(rate?
   "Muitos pedidos em pouco tempo. Aguarde um minuto e tente de novo — ou entre com a sua senha.":
   "Não foi possível pedir o link agora. Tente de novo em alguns minutos ou entre com a sua senha. Se precisar, chame no WhatsApp (41) 8823-5598.",
   true,"customer-auth-status");
 }finally{setBusy(false);}
});
el("customer-resend-confirmation").addEventListener("click",async()=>{
 if(busy||!db)return;
 const email=(pendingConfirmationEmail||el("customer-login-email").value.trim()).toLowerCase();
 if(!email){notify("Informe seu e-mail para reenviar o link de confirmação.",true,"customer-auth-status");return;}
 setBusy(true);
 try{
  const {error}=await db.auth.resend({type:"signup",email,
   options:{emailRedirectTo:location.origin+"/minha-proxiti/"}});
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
  notify("A senha deve ter de 10 a 72 caracteres, com letra, número e símbolo, e as duas senhas precisam coincidir.",
   true,"customer-auth-status");return;
 }
 setBusy(true);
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
   formMode("login");setLoginMethod("password");el("customer-login-email").value=email;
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
   formMode("login");setLoginMethod("password");el("customer-login-email").value=email;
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
 setBusy(true);
 try{
  const {error}=await db.auth.resetPasswordForEmail(
   el("customer-recovery-email").value.trim(),
   {redirectTo:location.origin+"/minha-proxiti/"});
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
 button.addEventListener("click",()=>showView(button.dataset.customerView));
for(const button of document.querySelectorAll("[data-open-customer-request]"))
 button.addEventListener("click",formRequest);
for(const button of document.querySelectorAll("[data-customer-shortcut]"))
 button.addEventListener("click",()=>showView(button.dataset.customerShortcut));
for(const button of document.querySelectorAll("[data-ticket-filter]"))
 button.addEventListener("click",()=>{ticketFilter=button.dataset.ticketFilter;render();});
for(const metric of document.querySelectorAll("[data-metric-view]")){
 const go=()=>{
  const target=metric.dataset.metricView;
  if(target==="open"){ticketFilter="open";render();showView("tickets");}
  else if(target==="tickets"){ticketFilter="all";render();showView("tickets");}
  else showView(target);
 };
 metric.addEventListener("click",go);
 metric.addEventListener("keydown",event=>{
  if(event.key==="Enter"||event.key===" "){event.preventDefault();go();}
 });
}
el("customer-refresh").addEventListener("click",()=>void reload("Dados atualizados."));
el("customer-close-ticket").addEventListener("click",()=>{
 activeTicket=null;stopPolling();el("customer-ticket-detail").hidden=true;
 el("customer-thread").replaceChildren();el("customer-detail-quotes").replaceChildren();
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
  await reload("Equipamento salvo.");showView("equipment");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
el("customer-device-clear").addEventListener("click",()=>{
 el("customer-device-form").reset();el("customer-device-id").value="";
});
el("customer-schedule-date").addEventListener("change",()=>{
 scheduleSlot=null;el("customer-schedule-status").textContent="";renderScheduleSlots();});
initSchedulePicker();
el("customer-schedule-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!event.currentTarget.reportValidity())return;
 const at=scheduleSlot,problem=scheduleError(at);
 if(problem){notify(problem,true,"customer-schedule-status");notify(problem,true);return;}
 setBusy(true);
 try{
  await read(db.rpc("proxiti_customer_schedule",{
   p_ticket:el("customer-schedule-ticket").value,p_at:at.toISOString(),
   p_modality:el("customer-schedule-modality").value,p_note:el("customer-schedule-note").value}));
  event.currentTarget.reset();initSchedulePicker();
  await reload("Solicitação de horário enviada para "+fmtSchedule(at)+
   " (Curitiba). Ainda não é reserva garantida: o Humberto confirma depois. Sem aviso automático por e-mail por enquanto — confira a confirmação aqui ou no WhatsApp.");
  showView("schedule");
 }catch(e){notify(err(e),true,"customer-schedule-status");notify(err(e),true);}
 finally{setBusy(false);}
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
el("customer-profile-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!event.currentTarget.reportValidity())return;
 setBusy(true);
 try{
  await read(db.rpc("proxiti_customer_update",{
   p_name:el("customer-profile-name").value,p_phone:el("customer-profile-phone").value,
   p_city:el("customer-profile-city").value,p_channel:el("customer-profile-channel").value}));
  await reload("Seu perfil foi atualizado.");showView("profile");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
el("customer-profile-password").addEventListener("click",async()=>{
 if(!user?.email)return;
 try{
  const {error}=await db.auth.resetPasswordForEmail(user.email,
   {redirectTo:location.origin+"/minha-proxiti/"});
  if(error)throw error;notify("Confira seu e-mail para alterar a senha.");
 }catch(e){notify("Não foi possível enviar o link de recuperação.",true);}
});
el("customer-message-form").addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!activeTicket||!event.currentTarget.reportValidity())return;
 const ticket=activeTicket,msg=el("customer-message").value.trim();if(!msg)return;
 setBusy(true);
 try{
  await api("account_reply",{ticket_id:ticket,message:msg});
  el("customer-message").value="";await loadConversation();
  notify("Mensagem enviada.");
 }catch(e){notify(err(e),true);}finally{setBusy(false);}
});
const requestForm=document.createElement("form");
requestForm.id="customer-request-form";requestForm.className="customer-form";
requestForm.innerHTML='<h2>Vamos entender o que aconteceu.</h2><p>Você pode pedir suporte remoto ou presencial. O atendimento avalia o contexto antes de propor qualquer serviço pago.</p><label>Como podemos ajudar?<input id="customer-request-subject" minlength="4" maxlength="160" required placeholder="Ex.: Notebook não inicia"></label><label>Modalidade<select id="customer-request-modality"><option value="remote">Suporte remoto</option><option value="on_site">Atendimento presencial</option></select></label><label>Equipamento (opcional)<select id="customer-request-device"><option value="">Nenhum equipamento específico</option></select></label><label>Conte o problema<textarea id="customer-request-description" minlength="8" maxlength="2000" rows="5" required placeholder="O que aconteceu e quando começou? Não informe senhas."></textarea></label><label class="check"><input id="customer-request-privacy" type="checkbox" required><span>Li a Política de Privacidade e autorizo o uso dos dados para este chamado.</span></label><div class="record-actions"><button class="primary" type="submit">Enviar solicitação</button><button class="secondary" id="customer-request-cancel" type="button">Cancelar</button></div>';
const requestSection=make("section",undefined,"customer-card");requestSection.id="customer-request-dialog";
requestSection.hidden=true;requestSection.append(requestForm);
el("customer-ticket-list").before(requestSection);
el("customer-request-cancel").addEventListener("click",()=>{requestSection.hidden=true;requestForm.reset();});
requestForm.addEventListener("submit",async event=>{
 event.preventDefault();if(busy||!authenticated()||!requestForm.reportValidity())return;
 setBusy(true);
 try{
  const device=(dashboard?.devices||[]).find(d=>d.id===el("customer-request-device").value);
  const deviceNote=device?"\n\nEquipamento: "+device.label+" ("+
   ({notebook:"Notebook",desktop:"Desktop",router:"Roteador",network:"Equipamento de rede",
     printer:"Impressora",phone:"Celular",other:"Outro"}[device.category]||"Equipamento")+")":"";
  const description=el("customer-request-description").value;
  const r=await api("account_open",{
   subject:el("customer-request-subject").value,
   description:description.slice(0,2000-deviceNote.length)+deviceNote,
   modality:el("customer-request-modality").value,
   device_id:device?.id||null,
   privacy_accepted:el("customer-request-privacy").checked});
  if(!r.id||!/^[a-f0-9]{64}$/i.test(r.access_token||""))
    throw new Error("O servidor não confirmou a criação do chamado.");
  try{localStorage.setItem("proxiti_ticket_"+r.id,JSON.stringify({
    token:r.access_token,savedAt:Date.now()}));}catch{}
  requestForm.reset();requestSection.hidden=true;
  await reload("Chamado #"+r.reference+" registrado. A triagem já pode começar. Ainda não há aviso automático por e-mail: acompanhe por aqui ou pelo WhatsApp.");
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
  flowType:"implicit",storageKey:"proxiti-customer-session"}});
}catch{
 cleanAuthUrl();formMode("login");notify("Não foi possível iniciar o acesso. Use o chat sem login.",true,"customer-auth-status");return;
}
db.auth.onAuthStateChange((event,session)=>queueMicrotask(()=>void useSession(event,session)));
formMode("login");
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
    authReturnHandled=true;cleanAuthUrl();showMagicLinkProblem();
   }
  }
 })();
}
})();
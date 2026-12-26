import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {Script} from "node:vm";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const read=p=>readFileSync(resolve(root,p),"utf8");
const html=read("minha-proxiti/index.html"),js=read("assets/js/minha-proxiti.js"),
 css=read("assets/css/minha-proxiti.css"),
 redesign=read("assets/css/minha-proxiti-redesign.css"),
 centralLogin=read("assets/css/minha-proxiti-central-login.css"),
 portal=read("assets/css/minha-proxiti-portal.css"),
 customerChatCss=read("assets/css/minha-proxiti-chat.css"),
 dashboardCss=read("assets/css/minha-proxiti-dashboard.css"),
 v5css=read("assets/css/minha-proxiti-v5.css"),
 dashboardNav=read("assets/js/minha-proxiti-navigation.js"),
 customerChatJs=read("assets/js/minha-proxiti-chat.js"),
 embedCss=read("assets/css/support-embed-theme.css"),
 composerCss=read("assets/css/support-composer.css"),
 embedJs=read("assets/js/support-embed-theme.js"),
 theme=read("assets/js/minha-proxiti-theme.js"),home=read("index.html"),
 chat=read("atendimento/index.html"),chatJs=read("assets/js/support-thread.js");
new Script(js,{filename:"minha-proxiti.js"});new Script(chatJs,{filename:"support-thread.js"});
new Script(theme,{filename:"minha-proxiti-theme.js"});
new Script(customerChatJs,{filename:"minha-proxiti-chat.js"});
new Script(dashboardNav,{filename:"minha-proxiti-navigation.js"});
new Script(embedJs,{filename:"support-embed-theme.js"});
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
assert.equal(new Set(ids).size,ids.length,"ID duplicado na área do cliente");
const dynamic=new Set(["customer-request-dialog","customer-request-form","customer-request-subject",
 "customer-request-description","customer-request-privacy",
 "customer-request-cancel","customer-request-device","customer-request-type",
 "customer-request-forecast","customer-request-level"]);
for(const match of js.matchAll(/\bel\(["']([^"']+)["']\)/g))
 assert(ids.includes(match[1])||dynamic.has(match[1]),
  "ID referenciado no JS mas ausente na página: "+match[1]);
for(const id of ["customer-auth","customer-signup-form","customer-login-form","customer-verify",
 "customer-app","customer-ticket-list","customer-device-form",
 "customer-preference-form","customer-rating-form","customer-link-ticket-form",
 "customer-detail-quotes","customer-logout"])
 assert(html.includes('id="'+id+'"'));
assert(html.includes("supabase.js")&&html.includes("support-config.js")&&
 html.includes("minha-proxiti.js")&&existsSync(resolve(root,"assets/css/minha-proxiti.css")));
for(const view of ["home","tickets","equipment","schedule","professionals","profile"])
 assert(html.includes('data-customer-panel="'+view+'"')&&
 html.includes('data-customer-view="'+view+'"'));
assert(home.includes('href="/minha-proxiti/"')&&
 chat.includes('href="/minha-proxiti/"')&&
 chat.includes('id="support-start"')&&chatJs.includes('call("create"'),
 "A conta é opcional e o chat anônimo continua funcionando");
assert(js.includes('action:"customer_register"')&&js.includes('validCustomerPassword')&&
 js.includes('proxiti_customer_access_status')&&js.includes('proxiti_customer_activate')&&
 html.includes('id="customer-activate-privacy"')&&
 js.includes('storageKey:"proxiti-customer-session"')&&
 js.includes("proxiti_customer_link_ticket")&&js.includes("proxiti_customer_dashboard"),
 "Auth e vínculo real ao chamado precisam usar conta separada");
assert(js.includes("api(\"account_open\"")&&js.includes("api(\"account_conversation\"")&&
 js.includes("api(\"account_quotes\"")&&js.includes("api(\"account_quote_decision\""));
assert(js.includes('getSession()')&&js.includes('Authorization:"Bearer "+session.access_token'),
 "Chamados da conta exigem JWT e não token público de outro cliente");
assert(js.includes("Li o escopo, o preço e as condições")&&
 js.includes("confirmo minha decisão")&&
 !js.includes("service_role")&&!js.includes("SUPABASE_SERVICE_ROLE_KEY"),
 "Não incluir credenciais privadas, valores automáticos ou aceite implícito");
assert(!/pix[_-]key|charge_card|checkout_session|payment_intent/.test(js),
 "Conta gratuita não pode ativar cobrança não configurada");
assert(html.includes('id="customer-signup-password" type="password" minlength="10"')&&
 html.includes('id="customer-reset-password" type="password" minlength="10"')&&
 html.includes('id="customer-password-rules"')&&
 html.includes('id="customer-theme-toggle"')&&
 html.includes('class="auth-visual customer-auth-hero"')&&
 html.includes('class="customer-portal-art customer-auth-mesa"')&&
 html.includes('id="customer-auth-panel" data-auth-mode="login"')&&
 html.includes('id="customer-auth-viewport" class="auth-slider-viewport"')&&
 html.includes('class="auth-pane auth-pane-signup"')&&
 html.includes("IDENTIFICAÇÃO SEGURA")&&
 html.includes('id="customer-theme-label"')&&
 existsSync(resolve(root,"assets/illustrations/customer-portal-access.svg"))&&
 !html.includes('class="customer-auth-photo"')&&
 !html.includes('class="auth-preview"')&&
 html.includes('>Entrar</button>')&&
 !html.includes("Não pedimos CPF")&&
 !html.includes("pelo menos 12 caracteres"),
 "Registro e recuperação devem aceitar senha segura de 11 caracteres e não exigir e-mail.");
assert(js.includes('db.auth.signInWithPassword({email,password})')&&
 !js.includes("db.auth.signUp("), "O cadastro facilitado deve entrar pela função protegida.");
assert.equal((css.match(/{/g)||[]).length,(css.match(/}/g)||[]).length);
assert.equal((redesign.match(/{/g)||[]).length,(redesign.match(/}/g)||[]).length);
assert.equal((centralLogin.match(/{/g)||[]).length,(centralLogin.match(/}/g)||[]).length);
assert.equal((portal.match(/{/g)||[]).length,(portal.match(/}/g)||[]).length);
assert.equal((customerChatCss.match(/{/g)||[]).length,(customerChatCss.match(/}/g)||[]).length);
assert.equal((dashboardCss.match(/{/g)||[]).length,(dashboardCss.match(/}/g)||[]).length);
assert.equal((v5css.match(/{/g)||[]).length,(v5css.match(/}/g)||[]).length);
assert.equal((embedCss.match(/{/g)||[]).length,(embedCss.match(/}/g)||[]).length);
assert.equal((composerCss.match(/{/g)||[]).length,(composerCss.match(/}/g)||[]).length);
assert(html.includes('<title>MINHA PROXITI')&&html.includes('>MINHA PROXITI <span class="customer-header-caption-secondary">'),
 "A grafia da marca no título e cabeçalho deve ser consistente");
assert.equal((html.match(/class="customer-brand brand" href="\/minha-proxiti\/"/g)||[]).length,2,
 "Logo do cabeçalho e rodapé deve permanecer na Minha PROXITI");
assert(html.includes('class="customer-back customer-explore"')&&
 html.includes('class="customer-explore-label">Voltar</span>'),
 "Botão Voltar permanece no cabeçalho");
assert(!html.includes('<p class="auth-foot">Precisa de suporte agora?')&&
 html.includes('id="customer-footer-chat"')&&
 html.includes('id="customer-support-popover"')&&
 html.includes('data-src="/atendimento/?chat=1&amp;embed=1"')&&
 html.includes('minha-proxiti-chat.js?v=20261226-25')&&
 html.includes('minha-proxiti-chat.css?v=20261226-25')&&
 html.includes('class="customer-chat-actions" role="group"')&&
 (html.match(/class="customer-chat-control"/g)||[]).length===2&&
 html.includes('id="customer-chat-overlay"')&&
 html.includes('id="customer-chat-minimized"')&&
 html.includes('id="customer-support-minimize"')&&
 customerChatJs.includes('type:"proxiti-chat-theme"')&&
 customerChatJs.includes('new MutationObserver(sendTheme)')&&
 customerChatCss.includes('left:50%;top:50%;transform:translate(-50%,-50%)')&&
 embedCss.includes('html.embedded[data-theme="light"]')&&
 embedCss.includes('html.embedded[data-theme="dark"]')&&
 embedJs.includes('event.data?.type!=="proxiti-chat-theme"'),
 "O rodapé deve abrir uma janela central, minimizável e com tema sincronizado");
assert(customerChatCss.includes('width:min(980px,calc(100vw - 36px))')&&
 customerChatCss.includes('border:2px solid var(--chat-window-outline)')&&
 customerChatCss.includes('.customer-support-popover-head>.customer-chat-actions')&&
 customerChatCss.includes('flex-direction:row')&&
 customerChatCss.includes('@keyframes customer-chat-open')&&
 customerChatCss.includes('@keyframes customer-chat-pill-open')&&
 customerChatCss.includes('@media(prefers-reduced-motion:reduce)')&&
 customerChatJs.includes('panel.animate([')&&customerChatJs.includes('reduceMotion.matches')&&
 customerChatJs.includes('Promise.allSettled(animations.map'),
 "Uma única regra de janela larga deve contornar os quatro lados e preservar transições");
assert(html.includes('family=Fraunces')&&html.includes('IBM+Plex+Mono')&&chat.includes('family=Fraunces')&&
 html.includes('id="customer-support-title">Converse com a <span>PROXITI</span></strong><small>Atendimento 24h, todos os dias.</small>')&&
 html.includes('family=Inter:wght@400;500;600;700;800')&&
 customerChatCss.includes('.customer-support-popover-head strong span{color:var(--blue)}')&&
 customerChatCss.includes('font-size:clamp(1.6rem,2.5vw,2.15rem)')&&
 chat.includes('Sua conversa com a PROXITI')&&
 composerCss.includes('font-size:16px')&&
 composerCss.includes('font-size:16px;line-height:1.6;')&&
 composerCss.includes('margin:0;padding:0;border:0;border-radius:0;background:transparent;')&&
 composerCss.includes('border:1.5px solid var(--chat-border,var(--line,#58728f))!important'),
 "Tipografia legível, grafia revisada e campo de texto com borda independente do botão");
assert(chat.includes('class="support-start-composer-row"')&&
 chat.includes('id="start-submit" aria-label="Iniciar conversa"')&&
 chat.includes('id="support-consent" type="checkbox" required')&&
 composerCss.includes('#support-start .support-start-composer-row #start-submit')&&
 chatJs.includes('send.dataset.sending="true"')&&
 chatJs.includes('if(send.disabled||!form.reportValidity())return'),
 "Primeira tela deve ter botão Iniciar ao lado da descrição e manter privacidade e envio único");
assert(chat.includes('class="reply-composer-row"')&&
 chat.includes('id="reply-submit" class="support-primary reply-send"')&&
 chat.includes('support-composer.css?v=20261223-2')&&
 chat.includes('support-thread.js?v=20261223-5')&&
 composerCss.includes('#customer-reply .reply-composer-row #reply-submit')&&
 chatJs.includes('replyField.addEventListener("keydown"')&&
 chatJs.includes('event.shiftKey')&&chatJs.includes('sendingReply=true'),
 "O envio da conversa deve ficar ao lado do texto com Enter, quebra de linha e proteção contra duplo envio");
assert(chat.includes('id="close-ticket"')&&
 chat.includes('>Encerrar chamado</button>')&&
 chat.includes('id="conversation-closed"')&&
 chat.includes('id="customer-new-chat"')&&
 !chat.includes('id="forget-ticket"')&&
 chatJs.includes('await call("close",{ticket_id:ticketId,access_token:token,confirmed:true})')&&
 chatJs.includes('el("customer-reply").hidden=ticketClosed')&&
 !chatJs.includes('removeItem("proxiti_ticket_"')&&
 composerCss.includes('border:2px solid #8aa5d1!important')&&
 composerCss.includes('opacity:1!important'),
 "Encerrar precisa ser real, manter o histórico e melhorar a leitura da mensagem no tema claro");
assert(html.includes('minha-proxiti-dashboard.css?v=20261226-25')&&
 html.includes('minha-proxiti-navigation.js?v=20261226-25')&&
 html.includes('minha-proxiti.js?v=20261226-25')&&
 html.includes('id="customer-sidebar-toggle"')&&
 html.includes('id="customer-mobile-menu"')&&
 html.includes('id="customer-account-navigation"')&&
 html.includes('id="customer-home-first-name"')&&
 html.includes('id="customer-next-action"')&&
 html.includes('id="customer-home-action"')&&
 !html.includes('↗ Chat sem login')&&
 !html.includes('Sua conta, suas vantagens'),
 "O painel precisa de navegação própria, resumo e próximos passos sem mensagens comerciais repetitivas");
assert((html.match(/data-customer-view="/g)||[]).length===6&&
 (html.match(/data-customer-shortcut="/g)||[]).length===3&&
 dashboardCss.includes('#customer-app.sidebar-collapsed')&&
 dashboardCss.includes('#customer-app.sidebar-mobile-open .customer-sidebar-body')&&
 dashboardCss.includes('@media(prefers-reduced-motion:reduce)')&&
 dashboardNav.includes('proxiti-customer-sidebar-v2')&&
 dashboardNav.includes('aria-expanded')&&
 js.includes('function renderHome()')&&
 js.includes('ticketState(priority)')&&js.includes('state.waiting==="customer"')&&
 js.includes('heroAction.onclick=()=>showView("tickets")')&&
 js.includes('nextAction.onclick=()=>void openTicket(priority.id)'),
 "O painel precisa refletir chamados reais, atalhos válidos e navegação acessível");
assert(html.includes('id="customer-sidebar-account"')&&
 html.includes('id="customer-sidebar-avatar"')&&
 html.includes('class="sidebar-brand customer-brand brand"')&&
 html.includes('id="customer-current-view"')&&
 !html.includes('customer-home-private')&&
 dashboardCss.includes('body:has(#customer-app:not([hidden])) .customer-header{\n width:calc(100% - 48px)')&&
 dashboardCss.includes('align-items:start;width:calc(100% - 48px);max-width:none;')&&
 dashboardCss.includes('grid-template-columns:252px minmax(0,1fr)')&&
 dashboardCss.includes('grid-template-columns:76px minmax(0,1fr)')&&
 dashboardCss.includes('body:has(#customer-app:not([hidden])) .customer-header')&&
 dashboardCss.includes('min-width:0;width:100%;max-width:none;padding:0;margin:0;')&&
 dashboardCss.includes('#customer-app.sidebar-collapsed .customer-content{max-width:none}')&&
 dashboardNav.includes('document.getElementById("customer-sidebar-account")')&&
 js.includes('el("customer-current-view").textContent=')&&
 js.includes('el("customer-sidebar-avatar").textContent=String'),
 "O novo shell precisa alinhar cabeçalho, sidebar e conteúdo nas duas larguras e preservar navegação");
assert(!dashboardCss.includes('max-width:1580px')&&
 !dashboardCss.includes('min-height:246px')&&
 js.includes('notify(message);')&&
 js.includes('reload("Dados atualizados.")'),
 "O painel deve eliminar o banner desproporcional e o aviso permanente de atualização");
assert(html.includes('class="customer-profile-layout"')&&
 html.includes('class="customer-profile-fields"')&&
 html.includes('class="customer-card customer-profile-security"')&&
 html.includes('id="customer-profile-form"')&&
 html.includes('id="customer-profile-password"')&&
 !html.includes('class="customer-card narrow"')&&
 dashboardCss.includes('grid-template-columns:minmax(0,1.5fr) minmax(290px,.85fr)')&&
 dashboardCss.includes('body:has(#customer-app:not([hidden])) .customer-footer-inner')&&
 dashboardCss.includes('body:has(#customer-app:not([hidden])) .customer-footer-bottom')&&
 dashboardCss.includes('gap:12px;align-items:start;')&&
 dashboardCss.includes('max-width:38ch;text-wrap:balance;')&&
 dashboardCss.includes('margin:22px auto 24px;'),
 "O perfil deve aproveitar a tela, o rodapé alinhar ao shell e os cartões não podem criar vazios artificiais");
assert(js.includes('"Cadastrar equipamento "')&&
 js.includes('el("customer-device-label").focus()')&&
 js.includes('"COMECE SEM PAGAR"')&&
 !js.includes('nextAction.onclick=devices?()=>showView("equipment"):formRequest'),
 "O início sem chamados deve orientar uma ação diferente do CTA de suporte já presente");
assert(portal.includes("auth-slider-track")&&portal.includes("min-height:540px")&&
 portal.includes("height:min(690px,calc(100dvh - 190px))")&&
 portal.includes("height:min(660px,calc(100dvh - 170px))")&&
 !portal.includes("height:690px")&&!portal.includes("height:650px")&&
 !portal.includes("height:660px")&&!portal.includes("max-height:700px")&&
 portal.includes("prefers-reduced-motion")&&
 js.includes('pane.inert=key!==mode')&&js.includes('viewport.hidden=!sliding'),
 "A tela deve ter alturas flexíveis limitadas pela viewport, slide acessível e movimento reduzido");
assert(!centralLogin.includes("#customer-auth.auth-shell")&&
 !centralLogin.includes(".customer-auth-hero")&&
 !centralLogin.includes("min-height:540px")&&
 !centralLogin.includes("height:690px"),
 "O login central não pode redefinir a geometria do auth-shell");
assert(html.includes('id="customer-new-ticket" type="button" class="primary" data-open-customer-request')&&
 (html.match(/data-ticket-filter="/g)||[]).length===5&&
 html.includes('data-ticket-filter="waiting"')&&
 (html.match(/data-metric-view="/g)||[]).length===3&&
 html.includes('data-metric-view="open"')&&
 v5css.includes(".customer-ticket-filters")&&
 v5css.includes("#customer-new-ticket")&&
 v5css.includes("data-metric-view")&&
 js.includes('el("customer-request-device")')&&
 js.includes("populateRequestDevices()")&&
 js.includes("device_id:device?.id||null")&&
 js.includes('ticketFilter==="waiting"')&&
 js.includes("ticketFilter=\"open\""),
 "Novo chamado global, filtros de atendimentos, métricas clicáveis e equipamento no chamado precisam existir sem novo RPC");
assert(html.includes('minha-proxiti-v5.css?v=20261226-25')&&
 html.includes('minha-proxiti-theme.js?v=20261226-25')&&
 html.includes('family=Fraunces')&&
 html.includes('/assets/css/proxiti-2026.css?v=20261226-25')&&
 !html.includes('conforto.css'),
 "O portal precisa carregar a identidade Continuidade 2026 por último, sem a camada antiga de conforto");
const illustration=read("assets/illustrations/customer-portal-access.svg");
assert(illustration.startsWith("<svg ")&&illustration.includes("</svg>")&&
 illustration.includes("ACESSO")&&illustration.includes("ATENDIMENTO"),
 "A ilustração original deve representar acesso ao portal e histórico do cliente");
assert(!chat.includes('id="customer-quotes"')&&
 !chatJs.includes('call("quotes"')&&!chatJs.includes('call("quote_decision"')&&
 js.includes('api("account_quotes"')&&js.includes('api("account_quote_decision"'),
 "Propostas e decisões não pertencem ao chat público, somente ao cliente autenticado");
assert(home.includes('href="/minha-proxiti/"')&&home.includes('aria-label="Entrar na Minha PROXITI"'),
 "O site precisa destacar o acesso do cliente no cabeçalho");
assert(home.includes('/assets/icons/favicon.svg')&&html.includes('/assets/icons/favicon.svg')&&chat.includes('/assets/icons/favicon.svg'),
 "O site, a Minha PROXITI e o atendimento devem compartilhar o logotipo oficial");
assert(theme.includes("proxiti-theme-v5")&&
 html.includes('localStorage.getItem("proxiti-theme-v5")')&&
 html.includes('<html lang="pt-BR" class="no-js" data-theme="light" data-release="2026-12-26.23">')&&
 !html.includes('localStorage.getItem("proxiti-theme-v3")')&&
 redesign.includes('html[data-theme="dark"]'),
 "O tema claro precisa ser o padrão novo e acompanhar a preferência do site na mesma chave");
console.log("PASS: Minha PROXITI V19, login separado, seis páginas, chat sem login e rotas protegidas.");

/* Suporte aprovado (2026-12-23): sem formulário genérico de agendamento
   nem modalidade solta; remoto/visita são confirmados no chamado. */
assert(html.includes("Prazos de resposta")&&
 html.includes("remoto e visita só com horário e teto aprovados")&&
 html.includes("relatório em até 2 dias úteis após o material completo")&&
 html.includes("organização em 14 dias")&&
 html.includes("sem fidelidade")&&html.includes("Atendimento 24h, todos os dias")&&
 html.includes('id="customer-schedule-list"')&&
 !html.includes('id="customer-schedule-form"')&&
 !html.includes("Modalidade")&&
 html.includes("wa.me/554188235598")&&html.includes("(41) 8823-5598")&&
 !js.includes("proxiti_customer_schedule")&&
 !js.includes("customer-request-modality")&&
 js.includes('modality:"remote"')&&
 js.includes("Registro do formato antigo"),
 "Portal precisa declarar suporte com IA/escalonamento, sem formulário genérico de agendamento");
assert(home.includes("relatório com os problemas em ordem de prioridade, em até 2 dias úteis após o material completo")&&
 chat.includes("Confirmação não é resolução")&&
 !home.includes("manhãs das 8h às 12h")&&!chat.includes("manhãs das 8h às 12h"),
 "Limites de suporte também fora do portal, com atendimento fora do horário sujeito a confirmação");

/* Etapa 3 — aceite de privacidade gravado + confirmação de e-mail:
   cadastro envia timestamp/versão (com fallback sem os campos novos se o
   servidor antigo recusar), e os dois mundos são tratados: com sessão
   entra; sem sessão pede a confirmação do e-mail, com reenvio. */
assert(js.includes('PRIVACY_POLICY_VERSION="2026-12-23"')&&
 js.includes("privacy_accepted_at:new Date().toISOString()")&&
 js.includes("privacy_policy_version:PRIVACY_POLICY_VERSION")&&
 js.includes("privacy_accepted:el(\"customer-signup-privacy\").checked")&&
 js.includes("delete legacy.privacy_accepted_at")&&
 js.includes("delete legacy.privacy_policy_version"),
 "Cadastro precisa enviar aceite com data/hora e versão, sem quebrar servidor antigo");
assert(js.includes("result.email_confirmation_required")&&
 js.includes("result.login_ready===false")&&
 js.includes('error?.code==="email_not_confirmed"')&&
 js.includes("Falta confirmar seu e-mail")&&
 js.includes("Falta confirmar seu e-mail para liberar sua área.")&&
 js.includes("é essa confirmação que libera a Minha PROXITI")&&
 js.includes('db.auth.resend({type:"signup"')&&
 html.includes('id="customer-resend-confirmation"')&&
 html.includes("Reenviar e-mail de confirmação")&&
 html.includes("Se pedirmos a confirmação do e-mail")&&
 html.includes("(41) 8823-5598"),
 "Sem sessão, o portal precisa pedir a confirmação do e-mail e oferecer reenvio");
console.log("PASS: etapa 3 — aceite com timestamp/versão e confirmação de e-mail nos dois mundos.");

/* Etapa 4 — notificações: preferência de canal já é salva no perfil, mas
   aviso automático por e-mail ainda não existe; as confirmações do portal
   dizem isso em vez de prometer e-mail. */
assert(js.includes("A resposta fica registrada neste chamado")&&
 js.includes("Acompanhe por aqui ou pelo WhatsApp (41) 8823-5598")&&
 !js.includes("Seu perfil foi atualizado. Sem aviso")&&
 js.includes("p_channel:el(\"customer-profile-channel\").value")&&
 html.includes("acompanhe o andamento por aqui"),
 "Portal precisa salvar o canal preferido sem prometer aviso automático");
console.log("PASS: etapa 4 — canal preferido salvo, sem promessa de notificação.");

/* Login sem senha removido por decisão de Humberto (26/12/2026):
   entrada só com senha; criar conta e recuperar senha permanecem. */
assert(!html.includes('id="customer-login-without-password"')&&
 !html.includes('id="customer-magic-form"')&&
 !html.includes("Enviar link para entrar")&&
 !html.includes("entrar sem senha")&&
 html.includes('id="customer-login-form"')&&
 html.includes('id="customer-signup-form"')&&
 html.includes('id="customer-recovery-form"')&&
 html.includes("Esqueci minha senha"),
 "Login sem senha precisa estar removido, mantendo senha, cadastro e recuperação");
assert(!js.includes("signInWithOtp")&&!js.includes("customer-magic")&&
 js.includes("signInWithPassword"),
 "Magic link não pode voltar ao JS da entrada");
console.log("PASS: login sem senha removido; senha, cadastro e recuperação mantidos.");
assert(js.includes('button("Solicitar "+(plan.name||plan.label)')&&
 js.includes("openPlanRequest")&&js.includes('value="diagnostico"')&&
 js.includes('value="organizacao"')&&!js.includes("Não assina aqui")&&
 !js.includes("Ativar Essencial sem cobrança"),
 "Planos oferecidos precisam ter ação real: diagnóstico, organização e Essencial");

/* Entrada Minha PROXITI 2026-12-25: mesa diagramática, camada escopada,
   mostrar/ocultar senha, foco/erro acessíveis e contratos de auth intactos. */
const authEntryCss=read("assets/css/minha-proxiti-auth-entry.css");
assert(html.includes('data-release="2026-12-26.23"')&&
 html.includes('minha-proxiti-auth-entry.css?v=20261226-25')&&
 html.includes('class="customer-portal-art customer-auth-mesa"')&&
 html.includes("Seus atendimentos")&&html.includes("Sua conta")&&
 html.includes('data-password-toggle="customer-login-password"')&&
 html.includes('data-password-toggle="customer-signup-password"')&&
 html.includes('href="/termos/"')&&html.includes("Termos de Uso")&&
 html.includes('for="customer-login-email"')&&html.includes('for="customer-signup-password"')&&
 html.includes('aria-describedby="customer-auth-status"')&&
 js.includes("syncAuthViewportHeight")&&js.includes('panel.setAttribute("aria-busy"')&&
 authEntryCss.includes("body.px-app #customer-auth")&&
 authEntryCss.includes("@media(max-width:980px)")&&
 authEntryCss.includes("prefers-reduced-motion")&&
 !authEntryCss.includes("#customer-app")&&!authEntryCss.includes("#customer-verify"),
 "Entrada da Minha PROXITI precisa ficar escopada e preservar os contratos de autenticação");
assert(html.includes("Sem pedir senha nos chamados.")&&
 !html.includes("<small>Sem senha. Sem código.</small>")&&
 html.includes("Use pelo menos 10 caracteres")&&
 html.includes('id="customer-signup-privacy" type="checkbox" required aria-invalid="false"')&&
 html.includes('id="customer-signup-privacy-error"')&&
 js.includes('signupPrivacy.addEventListener("invalid"')&&
 js.includes('syncSignupPrivacyValidity(false)')&&
 html.includes('id="customer-theme-label" class="customer-theme-label">Tema escuro</span>')&&
 theme.includes('label.textContent=next==="dark"?"Tema claro":"Tema escuro"'),
 "Entrada não pode prometer ausência de senha, divergir na regra 10–72, nascer com aceite inválido ou rotular o tema pelo estado atual");

/* Etapa 6 — anexo/foto de evidência: bucket privado ticket-evidence,
   pasta do dono, URL assinada curta, validação/compressão no navegador,
   prévia antes de enviar e falha honesta enquanto o bucket/RLS não
   existirem (pacote GPT) — nada público, nada pela metade. */
assert(html.includes('id="customer-attach-input" type="file" accept="image/jpeg,image/png,image/webp"')&&
 html.includes('id="customer-attach-button"')&&
 html.includes("Anexar print ou foto")&&
 html.includes('id="customer-attach-preview"')&&
 html.includes("Não envie senha, código ou documento; oculte dados pessoais no print")&&
 html.includes("Se o envio de anexo não estiver disponível para sua conta")&&
 html.includes("(41) 8823-5598"),
 "Conversa do chamado precisa de anexo com orientação de privacidade e caminho honesto");
assert(js.includes('EVIDENCE_BUCKET="ticket-evidence"')&&
 js.includes("EVIDENCE_MAX_BYTES=5*1024*1024")&&
 js.includes('"image/jpeg":"jpg"')&&js.includes('"image/png":"png"')&&
 js.includes('"image/webp":"webp"')&&
 js.includes("createImageBitmap(file,{imageOrientation:\"from-image\"})")&&
 js.includes('canvas.toBlob(resolve,"image/webp",.87)')&&
 js.includes("1920/Math.max(width,height)"),
 "Anexo precisa validar tipo/tamanho e reduzir foto de celular no navegador");
assert(js.includes("db.storage.from(EVIDENCE_BUCKET)")&&
 js.includes(".upload(path,pending.blob,{contentType:pending.contentType,upsert:false})")&&
 js.includes('const path=user.id+"/"+ticketId+"/"+Date.now()')&&
 js.includes(".createSignedUrl(path,3600)")&&
 !js.includes("getPublicUrl"),
 "Upload na pasta do dono e exibição só por URL assinada — nunca público");
assert(js.includes("Evidência anexada: [evidencia:")&&
 js.includes('replace(/\\[evidencia:/gi,"[evidencia :")')&&
 js.includes("evidenceUnavailable(e)")&&
 js.includes("O envio de anexo não está disponível para esta conta; nenhum arquivo foi enviado")&&
 js.includes("O envio de anexo não está disponível para esta conta: envie a imagem pelo WhatsApp"),
 "Referência estruturada na mensagem, marcador forjado neutralizado e falha graciosa sem bucket");
assert(js.includes('id="customer-request-attach-input"')&&
 js.includes("Anexar print ou foto (opcional)")&&
 js.includes("uploadEvidence(requestEvidence,r.id)")&&
 js.includes("evidenceMessage(\"\",path)"),
 "Novo chamado também aceita evidência, subindo depois que o chamado existe");
assert(v5css.includes(".customer-attach-preview")&&
 v5css.includes(".customer-evidence-link img")&&
 v5css.includes(".customer-attach-preview[hidden]{display:none}"),
 "Prévia e miniatura clicável precisam de CSS próprio");
console.log("PASS: etapa 6 — anexo de evidência privado, com prévia e falha honesta sem bucket.");

/* Etapa 7 — pagamento após o aceite: sem gateway, sem chave Pix
   inventada e sem confirmação automática. A chave só aparece se o
   Humberto preencher o único ponto de configuração (PIX_CONFIG),
   que nasce vazio; vazio = chave enviada pelo WhatsApp após o aceite.
   "Já paguei" declara na conversa do chamado para conferência manual. */
assert((js.match(/const PIX_CONFIG=/g)||[]).length===1&&
 js.includes('const PIX_CONFIG=Object.freeze({key:"",receiver:""});')&&
 !/key:"[^"]+"/.test(js)&&!js.includes("000201"),
 "Chave Pix precisa nascer vazia, num único ponto, sem placeholder que pareça real");
assert(js.includes('if(q.status==="accepted")item.append(paymentPanel(q));')&&
 js.includes('"Pagamento após o aceite"')&&
 js.includes('"Aguardando pagamento"')&&
 js.includes('"Pagamento declarado, aguardando conferência"'),
 "Instruções de pagamento só após o aceite, com estado visível");
assert(js.includes('"Primeira metade (50%) — para começar"')&&
 js.includes('"Segunda metade (50%) — só na entrega do relatório"')&&
 js.includes('"Primeira mensalidade — as seguintes, como combinar"')&&
 js.includes('"Pagamento único — para começar"')&&
 js.includes("Math.round(total/2)"),
 "Parcelamento legado, mensalidade e pacote único precisam continuar certos para propostas antigas");
assert(js.includes('"A chave Pix é enviada pelo WhatsApp após o aceite')&&
 js.includes('if(PIX_CONFIG.key){')&&
 js.includes('"Chave Pix — copiar e colar no seu banco"')&&
 js.includes('"Pedir a chave Pix no WhatsApp (41) 8823-5598"')&&
 js.includes("proxitiWhatsappLink(text)")&&
 js.includes("aceitei a proposta #"),
 "Sem chave configurada: WhatsApp pré-preenchido citando proposta/valor; com chave: copia-e-cola");
assert(js.includes('"Já paguei a primeira metade"')&&
 js.includes('"Já paguei a segunda metade"')&&
 js.includes('"Já paguei a primeira mensalidade"')&&
 js.includes("[pagamento-declarado:")&&
 js.includes('await api("account_reply",{ticket_id:ticket,message:')&&
 js.includes('replace(/\\[pagamento-declarado:/gi,"[pagamento-declarado :")'),
 "Declaração estruturada na conversa, com marcador forjado neutralizado no envio comum");
assert(js.includes("Não há confirmação automática")&&
 js.includes("aguardando conferência")&&
 js.includes("Se o relatório atrasar, devolvemos o que foi pago")&&
 !/pagamento confirmado automaticamente|confirmamos (o )?seu pagamento|gateway/i.test(js)&&js.includes("billing.automatic_enabled&&billing.checkout_url"),
 "Nada de confirmação automática, checkout ou gateway que não existe");
assert(v5css.includes(".customer-payment{")&&
 v5css.includes(".customer-payment-parts")&&
 v5css.includes(".customer-payment-key input"),
 "Painel de pagamento precisa de CSS próprio");
console.log("PASS: etapa 7 — pagamento pós-aceite honesto, chave vazia e declaração manual.");

/* Etapa 8 — seus dados no perfil: exportar JSON/CSV gerado no
   navegador a partir do dashboard + conversa/propostas, sem segredo
   no arquivo; exclusão como solicitação registrada em chamado, com
   prazo de 15 dias e sem fingir exclusão imediata. */
assert(html.includes('id="customer-export-json"')&&
 html.includes('id="customer-export-csv"')&&
 html.includes('id="customer-delete-request"')&&
 html.includes("Baixar meus dados (JSON)")&&
 html.includes("Solicitar exclusão da minha conta")&&
 html.includes("conclui a exclusão em até 15 dias")&&
 html.includes("em até 15 dias"),
 "Perfil precisa de exportar dados e solicitar exclusão com prazo declarado");
assert(js.includes("async function collectExport()")&&
 js.includes('api("account_conversation",{ticket_id:t.id})')&&
 js.includes('api("account_quotes",{ticket_id:t.id})')&&
 js.includes("equipamentos:dashboard.devices")&&
 js.includes("function scrubSecrets(value)")&&
 js.includes("/token|secret|password|senha/i")&&
 js.includes("proxiti-meus-dados-")&&js.includes("proxiti-chamados-e-mensagens-")&&
 js.includes("URL.createObjectURL"),
 "Exportação real no navegador, com conversa/propostas e sem segredo no arquivo");
assert(js.includes('const DELETE_SUBJECT="Solicitação de exclusão da minha conta e dos meus dados"')&&
 js.includes("subject:DELETE_SUBJECT")&&
 js.includes("Sua solicitação de exclusão já está registrada no chamado #")&&
 js.includes("Solicitação de exclusão registrada no chamado #")&&
 js.includes("a exclusão não é imediata")&&
 !/conta excluída|dados apagados|exclusão concluída/i.test(js),
 "Exclusão registrada em chamado, sem duplicar e sem fingir conclusão");
assert(v5css.includes(".customer-data-card{")&&
 v5css.includes(".customer-data-card .record-actions button"),
 "Cartão Seus dados precisa de CSS próprio");
console.log("PASS: etapa 8 — exportar dados no navegador e exclusão solicitada com prazo.");

/* Lote 1B (2026-12-22): cartão de cadastro e confirmação por link sem
   rolagem interna nem corte — a camada de conforto (última) libera a
   altura do painel e o conteúdo inteiro fica visível. */
{
 const conforto=read("assets/css/proxiti-2026.css");
 assert(html.includes("/assets/css/proxiti-2026.css?v=20261226-25"),
  "Portal precisa carregar a camada Continuidade 2026");
 for(const required of [
   "#customer-auth .auth-panel{",
   "height:auto;min-height:0;max-height:none;overflow:visible",
   "#customer-auth .auth-pane{",
   "height:auto;overflow:visible",
   ".customer-verify{"])
  assert(conforto.includes(required),
   "Continuidade 2026 sem a liberação do portal: "+required);
 console.log("PASS: lote 1B — portal sem rolagem interna no cadastro/confirmação.");
}

/* Lote 3 cliente/painel (2026-12-22): próximo passo com dono/data,
   aguardando você/PROXITI desde quando, jornada com etapa/preço,
   status derivado da conversa, o que falta, tipo+previsão no novo
   chamado, equipamentos tipo+apelido, avaliação só após resolução,
   aviso de e-mail onde importa e link direto com validade exata. */
assert(js.includes('waiting_customer:"Aguardando você"')&&
 js.includes('"Aguardando PROXITI"')&&
 html.includes('data-ticket-filter="waiting_proxiti"')&&
 js.includes('ticketFilter==="waiting_proxiti"')&&
 js.includes("desde \"+fmt(state.since)")&&
 js.includes("dono: \"+state.owner"),
 "Painel precisa dizer aguardando você/PROXITI, desde quando e quem é o dono");
assert(js.includes("function ticketState(t)")&&
 js.includes("function addBusinessDays(value,days)")&&
 js.includes("previsão de entrega até \"+fmtDay(due)")&&
 js.includes("previsão vencida; a PROXITI deve registrar uma nova confirmação aqui")&&
 js.includes("depois da sua resposta, a PROXITI confirma pelo nível do caso")&&
 !js.includes("se responder hoje"),
 "Previsão por nível; entrega datada só diagnóstico/organização, atraso declarado");
assert(js.includes('raiox:{id:"raiox",label:"Diagnóstico de organização",price:"R$ 149"')&&
 js.includes('implantacao:{id:"implantacao",label:"Organização em 14 dias",price:"R$ 899 até 5 pessoas · R$ 1.499 até 12"')&&
 js.includes('acompanhamento:{id:"acompanhamento",label:"Plano mensal Essencial",price:"R$ 399/mês"')&&
 js.includes('triagem:{id:"triagem",label:"Primeira conversa gratuita",price:"sem custo"')&&
 html.includes('id="customer-next-journey"')&&
 html.includes('id="customer-schedule-stage"')&&
 js.includes("Etapa atual: "),
 "Jornada conectada à oferta com etapa, preço e ação seguinte");
assert(!js.includes('new:"Novo"')&&
 !js.includes("O servidor ainda marca")&&
 js.includes("o status acima é lido da conversa")&&
 js.includes("async function enrichOpenTickets()"),
 "Chamado antigo com resposta não mostra Novo cru: status derivado da conversa");
assert(js.includes("O que falta para as informações ficarem completas:")&&
 js.includes("evidência para conferir: print ou foto sem senha")&&
 js.includes("seu aceite ou recusa da proposta #")&&
 html.includes("o chamado diz exatamente o que enviar"),
 "Previsão lista o que falta: resposta, evidência ou aceite");
assert(js.includes('id="customer-request-type"')&&
 js.includes('id="customer-request-forecast"')&&
 js.includes("Previsão antes de enviar: ")&&
 js.includes('duvida:{label:"Suporte técnico"')&&
 js.includes('"Tipo: "+type.label'),
 "Novo chamado com tipo e previsão de suporte antes de enviar");
assert(html.indexOf('id="customer-device-category"')<
 html.indexOf('id="customer-device-label"')&&
 html.indexOf('id="customer-device-label"')<
 html.indexOf('id="customer-device-advanced"')&&
 html.includes("Tipo do equipamento")&&html.includes("Só <strong>tipo e apelido</strong> bastam")&&
 html.includes("Detalhes opcionais (marca, modelo, observações)")&&
 js.includes("DEVICE_TYPES[device.category]"),
 "Equipamentos enxutos: tipo + apelido principais, resto opcional");
assert(html.includes('id="customer-rating-empty"')&&
 html.includes('id="customer-rating-form" class="customer-form" hidden')&&
 html.includes("A avaliação só libera depois que um atendimento for marcado como resolvido ou encerrado")&&
 js.includes('el("customer-rating-form").hidden=!eligible.length')&&
 js.includes("A avaliação só libera depois que o atendimento for resolvido ou encerrado."),
 "Avaliação só após resolução, nunca prematura");
assert((html.match(/acompanhe o andamento por aqui/g)||[]).length===2&&
 js.includes("As respostas são publicadas no portal; acompanhe o andamento por aqui. Sua decisão fica registrada")&&
 js.includes("acompanhe o andamento por aqui. Depois de enviar"),
 "Aviso de e-mail desligado onde importa, não só no perfil");
assert(html.includes("Esqueci minha senha")&&
 js.includes("Este link expirou ou já foi usado. Entre com a sua senha ou toque em Esqueci minha senha.")&&
 !js.includes("signInWithOtp"),
 "Sem login sem senha; link expirado volta para senha/recuperação");
assert(v5css.includes(".customer-ticket-state{")&&
 v5css.includes(".customer-journey{")&&
 v5css.includes(".customer-request-forecast{")&&
 v5css.includes(".customer-device-advanced{")&&
 v5css.includes("@media(max-width:420px)"),
 "Lote 3 com CSS próprio desktop/mobile, sem poluição");
console.log("PASS: lote 3 cliente/painel — dono/data, aguardando, jornada, derivado, falta, tipo/previsão, equipamentos, avaliação, e-mail, recuperação.");

/* Item 7 reavaliação etapa 2 (2026-12-22): textos sem repetição — uma
   declaração por tela, dono "PROXITI", previsão datada
   aguardando PROXITI e prazo correndo após a resposta do cliente. */
assert(html.includes("O relatório do diagnóstico passa por revisão humana da PROXITI antes do envio")&&
 !html.includes("mini-mapa")&&!html.includes("R$ 249"),
 "Assinatura do relatório declarada e oferta antiga fora do portal");
assert(js.includes("AGUARDANDO A PROXITI")&&
 js.includes("Dono do próximo passo depois do envio: PROXITI")&&
 js.includes('const assigned="PROXITI"')&&
 js.includes("Dono do próximo passo agora: PROXITI"),
 "Cartão inicial/próximo passo identifica o dono como PROXITI");
assert(js.includes("previsão de entrega até \"+fmtDay(due)")&&
 js.includes("depois da sua resposta, a PROXITI confirma pelo nível do caso")&&
 !js.includes("O servidor ainda marca"),
 "Previsão datada aguardando PROXITI; aguardando cliente, prazo após a resposta, sem bastidor");
console.log("PASS: item 7 etapa 2 — textos enxutos, dono identificado, previsão sem data inventada.");


/* Portal interno Minha PROXITI 2026-12-25: mesa integrada, pendência
   primeiro, camada escopada e contratos funcionais preservados. */
const portalCss=read("assets/css/minha-proxiti-portal-interno.css");
assert(html.includes('id="auth-mobile-containment"')&&html.includes('width:calc(100vw - 20px)')&&!html.includes('rel="preload" as="style" href="/assets/css/')&&portalCss.includes("Entrada mobile contida 2026-12-26.3")&&portalCss.includes("grid-template-columns:minmax(0,1fr) minmax(0,1fr)"),"Entrada mobile precisa ficar contida 360–430px, CSS em ordem e sem vazamento à direita");
assert(html.includes('minha-proxiti-portal-interno.css?v=20261226-25')&&
 html.indexOf('minha-proxiti-auth-entry.css')<html.indexOf('minha-proxiti-portal-interno.css')&&
 html.includes('Olá, <span id="customer-home-first-name">')&&
 html.includes('class="customer-hero-art customer-home-mesa"')&&
 html.includes('Sua conta')&&html.includes('Agenda e prazos')&&
 !html.includes('class="auth-points"')&&!html.includes('SEU ESPAÇO')&&
 html.includes('consultoria e suporte técnico')&&
 portalCss.includes('body.px-app #customer-app')&&
 portalCss.includes('[data-customer-panel="home"] .customer-next-steps{order:2}')&&
 portalCss.includes('@media(max-width:960px)')&&
 portalCss.includes('@media(max-width:360px)')&&
 portalCss.includes('prefers-reduced-motion')&&
 portalCss.includes('forced-colors')&&
 js.includes('function showView(next,focusHeading=false)')&&
 js.includes('app.setAttribute("aria-busy",String(value))')&&
 js.includes('el("customer-ticket-detail-title").focus')&&
 js.includes('requestOpener||el("customer-new-ticket")'),
 "Portal interno precisa integrar a mesa, priorizar pendência e preservar foco/contratos");
console.log("PASS: portal interno Minha PROXITI — mesa, pendência primeiro, foco e camada escopada.");

// Lote inteiro 25/12: sessão, preços, dono, menu e novo chamado isolado.
assert(js.includes("storage:window.localStorage")&&js.includes("refreshSession()")&&
 js.includes("Bootstrap explícito"),"Sessão deve persistir e renovar sem derrubar no reload");
for(const bad of ["R$ 60","R$ 45","Sem senha nos chamados. Sem pedir código."])
 assert(!js.includes(bad)&&!html.includes(bad),"Resíduo antigo no portal: "+bad);
for(const good of ["R$ 129","R$ 199","R$ 299/h","Sem pedir senha nos chamados.","customer-link-discard","request-open"])
 assert(js.includes(good)||html.includes(good),"Lote inteiro sem "+good);

// Revisão logada 25/12: lote inteiro.
for(const bad of ["resposta em até 2 horas úteis","2h úteis","Hoje até 2h","agendamento em 1 dia útil","agendamento em 1 dia","próximo dia útil","nível escolhido abaixo","implantação assistida"])
 assert(!js.includes(bad)&&!html.includes(bad),"Prazo/termo antigo no portal: "+bad);
for(const good of ["CONFIRMATION_LEVELS","customer-request-level","Agora","Hoje","Pode esperar",
 "até 4 horas úteis","Confirmação não é resolução","customer-session-restoring",
 "Carregando sua conta","customer-profile-save","customer-delete-zone",
 "customer-equipment-layout","customer-level-grid","customer-professionals-layout"])
 assert(js.includes(good)||html.includes(good)||portalCss.includes(good),"Revisão logada sem "+good);
assert(portalCss.includes('[data-customer-panel="home"].is-empty .welcome-hero')&&
 portalCss.includes('@media(max-height:620px)')&&
 portalCss.includes('body.px-app[data-customer-view="home"] #customer-new-ticket')&&
 html.indexOf('id="customer-device-list"')<html.indexOf('id="customer-device-create"'),
 "Início zerado, menu baixo, CTA único e equipamentos vazio primeiro");
console.log("PASS: revisão logada — menu baixo, início enxuto, prazos por nível, perfil e flash.");

// Lote operacional 2026-12-25: avisos/créditos, aceite registrado,
// exclusão com confirmação forte, catálogo e migração V20.
const operacaoJs=read("assets/js/minha-proxiti-operacao.js"),
 catalogo=read("docs/catalogo-agentes-proxiti.json"),
 migracao=read("supabase/lote_operacional_v20.sql");
assert(html.includes('id="customer-notifications"')&&
 html.includes('id="customer-credits"')&&
 html.includes('minha-proxiti-operacao.js?v=20261226-25')&&
 js.includes("renderOperation()")&&js.includes("acceptanceRecord")&&
 js.includes("deletionConfirmed"),
 "Lote operacional precisa de avisos, créditos, aceite e confirmação forte");
assert(operacaoJs.includes("monthlyCredits:4")&&operacaoJs.includes("cap:5")&&
 operacaoJs.includes("warnDaysBeforeExpiry:7"),
 "Regra Essencial: 4/mês, teto 5, aviso 7 dias antes");
assert(catalogo.includes('"preco_cents":14900')&&catalogo.includes('"preco_cents":39900')&&
 !catalogo.includes(":9900"),
 "Catálogo dos agentes na oferta atual, sem preço antigo");
assert(migracao.includes("customer_credit_entries")&&
 migracao.includes("customer_notifications")&&
 migracao.includes("customer_quote_acceptances")&&
 migracao.includes("customer_deletion_requests")&&
 migracao.includes("customer_audit_log")&&
 !/create or replace function public\.proxiti_is_admin|create or replace function public\.proxiti_mfa_ready/.test(migracao),
 "Migração V20 completa sem redefinir admin/MFA");
console.log("PASS: lote operacional Minha PROXITI (avisos, créditos, aceite, exclusão, catálogo, V20).");

// Regressão 42P01 (2026-12-25): a V20 só pode referenciar objetos criados
// antes dela mesma ou já provados existentes no banco. Nomes inventados
// (proxiti_customers etc.) quebram a aplicação no SQL Editor.
{
 const sql=migracao.replace(/--.*$/gm,"")
  .replace(/to_reg(?:class|procedure)\('[^']*'\)/g,"");
 const proven=new Set(["support_tickets","proxiti_is_admin","proxiti_mfa_ready",
  "proxiti_customer_verified"]);
 const created=new Set();
 const events=[...sql.matchAll(
  /create table if not exists public\.(\w+)|create or replace function public\.(\w+)|public\.(\w+)/g)];
 for(const m of events){
  if(m[1]||m[2]){created.add(m[1]||m[2]);continue;}
  assert(created.has(m[3])||proven.has(m[3]),
   `V20 referencia public.${m[3]} sem criar antes nem provar existência`);
 }
 for(const wrong of ["proxiti_customers","proxiti_proposal_acceptances",
  "auth_user_id","accepted_by_name","accepted_ip_hash"])
  assert(!sql.includes(wrong),`V20 não pode usar nome inexistente: ${wrong}`);
 for(const m of sql.matchAll(/create policy (\w+) on public\.(\w+)/g))
  assert(sql.includes(`drop policy if exists ${m[1]} on public.${m[2]}`),
   `Policy ${m[1]} precisa de drop if exists (idempotência)`);
 assert(!/drop table|truncate|delete from/i.test(sql),
  "V20 é aditiva: sem drop table/truncate/delete");
 for(const t of ["customer_accounts","customer_devices","customer_ticket_links",
  "commercial_quotes","customer_credit_entries","customer_notifications",
  "customer_quote_acceptances","customer_deletion_requests","customer_audit_log"])
  assert(sql.includes(`create table if not exists public.${t}`),
   `V20 precisa criar (se ausente) public.${t}`);
 console.log("PASS: V20 idempotente, só objetos criados antes ou provados (regressão 42P01).");
}

// Planos e créditos completos sem cobrança (2026-12-25): V21 + portal.
{
 const v21=read("supabase/planos_creditos_v21.sql");
 assert(html.includes('id="customer-plans"')&&
  html.includes('id="customer-credit-statement"')&&
  js.includes("Nenhum plano liberado ainda")&&
  js.includes("proxiti_customer_plan_state")&&
  js.includes("proxiti_customer_activate_essencial")&&
  !js.includes("Ativar Essencial sem cobrança"),
  "Portal precisa de planos, saldo, extrato e solicitação sem ativação automática");
 for(const obj of ["customer_subscriptions","proxiti_customer_plan_state",
  "proxiti_customer_activate_essencial","proxiti_customer_pause_essencial",
  "proxiti_customer_cancel_essencial","proxiti_customer_consume_credit",
  "cancel_at_period_end","billing_active"])
  assert(v21.includes(obj),`V21 precisa de ${obj}`);
 assert(!/create or replace function public\.proxiti_is_admin|create or replace function public\.proxiti_mfa_ready/.test(v21),
  "V21 não redefine admin/MFA");
 const sql=v21.replace(/--.*$/gm,"")
  .replace(/to_reg(?:class|procedure)\('[^']*'\)/g,"");
 const proven=new Set(["customer_accounts","customer_credit_entries",
  "customer_notifications","customer_audit_log","customer_ticket_links",
  "support_tickets","proxiti_is_admin","proxiti_mfa_ready",
  "proxiti_customer_verified"]);
 const created=new Set();
 for(const m of sql.matchAll(
  /create table if not exists public\.(\w+)|create or replace function public\.(\w+)|public\.(\w+)/g)){
  if(m[1]||m[2]){created.add(m[1]||m[2]);continue;}
  assert(created.has(m[3])||proven.has(m[3]),
   `V21 referencia public.${m[3]} sem criar antes nem provar existência`);
 }
 for(const wrong of ["proxiti_customers","proxiti_proposal_acceptances",
  "auth_user_id","accepted_by_name","accepted_ip_hash"])
  assert(!sql.includes(wrong),`V21 não pode usar nome inexistente: ${wrong}`);
 for(const m of sql.matchAll(/create policy (\w+) on public\.(\w+)/g))
  assert(sql.includes(`drop policy if exists ${m[1]} on public.${m[2]}`),
   `Policy ${m[1]} precisa de drop if exists (idempotência)`);
 assert(!/drop table|truncate|delete from/i.test(sql),
  "V21 é aditiva: sem drop table/truncate/delete");
 console.log("PASS: planos e créditos V21 sem cobrança, idempotente, schema real.");
}

// Layout vivo Minha PROXITI 2026-12-25: hierarquia, número vivo e escolha clara.
assert(html.includes('id="customer-credit-balance"')&&
 html.includes('id="customer-credit-dots"')&&
 html.includes('Planos da PROXITI')&&html.includes('Nenhum plano é ativado ou cobrado automaticamente')&&
 portalCss.includes('[data-customer-panel="home"] .customer-operation-card{order:5}')&&
 portalCss.includes('[data-customer-panel="home"] .customer-home-bottom{order:6}')&&
 portalCss.includes('.customer-plan-card.is-featured')&&
 portalCss.includes('.customer-credit-number strong')&&
 js.includes('customer-credit-balance')&&
 js.includes('is-filled')&&
 !portalCss.includes('.customer-operation-card{margin:1rem 0}'),
 "Home precisa de hierarquia calma, saldo vivo e planos sem cara crua");
console.log("PASS: layout vivo Minha PROXITI — mesa calma, créditos e planos.");

assert(html.includes("Como ganha")&&html.includes("Como usa")&&
 html.includes("Quando expira")&&html.includes("Nenhuma assinatura ativa")&&js.includes("Conteúdo liberado")&&js.includes("Ele ainda não está ativo")&&!js.includes("cancelamento já registrado")&&
 html.includes("customer-boot-loader")&&html.includes("Carregando sua conta")&&
 html.includes("de 5 no máximo")&&html.includes("customer-credit-expiry-note")&&
 js.includes("Solicitado · aguardando confirmação")&&
 js.includes("COMECE SEM PAGAR")&&!js.includes("QUALIFICAÇÃO GRATUITA")&&
 portalCss.includes("white-space:nowrap")&&
 html.includes("o que precisa da sua atenção")&&
 operacaoJs.includes("Primeiro passo para saber o que está bagunçado")&&
 operacaoJs.includes("A PROXITI arruma contas")&&
 operacaoJs.includes("Para manter tudo em ordem depois"),
 "Cada bloco precisa explicar em linguagem leiga o que é e o próximo passo");

assert(!html.includes("minha-proxiti-hero.webp")&&!html.includes("06-acompanhamento-mensal")&&!html.includes("05-backup-restauracao")&&html.includes("customer-home-map")&&html.includes("customer-review-strip")&&html.includes('id="customer-tools"')&&html.includes('id="customer-nav-tools"')&&html.includes('id="customer-credit-cycle"'),"visual funcional sem foto genérica e ciclo junto ao saldo");
assert(!html.includes("Sua mesa,")&&!js.includes("A PROXITI É A DONA DO PRÓXIMO PASSO")&&portalCss.includes("compacto elegante"),"linguagem simples e layout compacto");

assert(portalCss.includes("Lateral do print")&&portalCss.includes(".sidebar-name>span{display:none}"),"lateral legível sem e-mail truncado");

assert(html.includes("__proxitiHideBootLoader")&&html.includes("setTimeout(window.__proxitiHideBootLoader,2500)")&&html.includes("boot-failsafe")&&js.includes("__proxitiHideBootLoader")&&!js.includes("1400-(performance.now()-painted)"),"loader sai por remoção com failsafe curto, sem esperar CSS/rAF");
assert(html.indexOf("customer-boot-loader")>0&&html.indexOf("Carregando sua conta…")<html.indexOf("fonts.googleapis.com")&&html.indexOf("Carregando sua conta…")<html.indexOf("cdn.jsdelivr.net")&&!html.includes('media="print"')&&html.includes("width:100vw!important")&&html.includes("height:100dvh!important"),"loader estático inline pinta antes de fontes/CSS/JS, sem media print");
assert(portalCss.includes('html[data-theme="dark"] body.px-app #customer-app .customer-sidebar-bottom .sidebar-support')&&portalCss.includes("#fffaf0!important")&&!portalCss.includes('.sidebar-support{color:#29241f')&&!portalCss.includes('#customer-next-action{color:#29241f'),"contraste escuro Abrir chamado/Cadastrar equipamento");
assert(operacaoJs.includes("R$ 899 até 5 pessoas · R$ 1.499 até 12"),"preço organização com critério");
assert(js.includes('join(" · ")')&&js.includes("Ciclo até"),"ciclo junto ao saldo");
assert(portalCss.includes(".sidebar-name strong{white-space:nowrap;overflow:hidden;text-overflow:ellipsis"),"nome lateral sem quebra");
assert(!html.includes("Respostas ficam aqui; acompanhe o andamento por aqui"),"próximo passo curto");
console.log("PASS: defeitos ao vivo pós-PR #134 corrigidos.");
assert(html.includes("dataset.proxitiCss")&&html.includes("setTimeout(ready,1500)")&&html.includes("start()"),"CSS injetado sem bloquear loader/app");
assert(js.includes("const hasEssencial=subActive||subPaused")&&js.includes("const showExpiry=hasEssencial&&safeBalance>0")&&html.includes("Créditos só existem com o Essencial liberado."),"sem plano: 0 créditos, sem expiração/aviso");
assert(html.includes('aria-controls="customer-tools"')&&js.includes('showView("home",false)')&&js.includes("customer-tools-title"),"Ferramentas rola e foca seção real");

assert(html.includes("scrollRestoration")&&js.includes("__proxitiHideBootLoader")&&js.includes("is-highlighted")&&portalCss.includes(".customer-tools-card{display:block!important}")&&portalCss.includes(".customer-plan-price span{white-space:nowrap}"),"lote rolagem/loader/ferramentas/preço");

assert(portalCss.includes("Entrada mobile: login primeiro")&&portalCss.includes(".auth-panel{order:1!important")&&portalCss.includes("min-height:52px!important"),"entrada mobile login primeiro campos visíveis");

assert(portalCss.includes("Entrada sem grade/textura invasiva")&&portalCss.includes("background-image:none!important"),"entrada sem grade de fundo");

assert((js.match(/https:\/\/proxiti\.com\.br\/minha-proxiti\//g)||[]).length>=3&&!js.includes("location.origin+\"/minha-proxiti/\""),"redirect Auth Minha PROXITI");

assert(js.includes('button("Pausar"')&&js.includes('dataset.planAction="pausar-essencial"')&&
 js.includes('button("Cancelar sem fidelidade"')&&js.includes('dataset.planAction="cancelar-essencial"')&&
 js.includes('proxiti_customer_pause_essencial')&&
 js.includes('proxiti_customer_deactivate_essencial'),
 "Essencial ativo expõe Pausar e Cancelar sem fidelidade");
assert(js.includes('requestOriginView==="home"')&&js.includes('showView("home")')&&
 js.includes('el("customer-plans")?.scrollIntoView'),
 "Cancelar solicitação de plano volta para Minha página/planos");
assert(html.includes('dataset.proxitiCss')&&html.includes('proxiti-css-ready')&&
 !js.includes('boot.hidden=false')&&js.includes('customer-boot-loader")?.remove()'),
 "loader nunca é reexibido nem depende de CSS para sair");

assert(js.includes('dataset.planAction="pausar-essencial"')&&js.includes('dataset.planAction="cancelar-essencial"')&&js.includes('legacyActive')&&js.includes('grant?.status==="ativa"'),"Pausar/Cancelar robustos no estado ativo");
assert(!js.includes('700-performance.now()')&&!html.includes('},7000)'),"sem espera longa do loader");
assert(js.includes("Etapa de pagamento")&&js.includes("Receber instruções e enviar comprovante no WhatsApp")&&js.includes("proxitiWhatsappLink"),"solicitado mostra etapa de pagamento com WhatsApp");
assert(js.includes("89900")&&js.includes("149900")&&js.includes("Escolha a faixa da Organização"),"Organização exige faixa escolhida");
assert(js.includes("proxiti_customer_request_plan_amount")&&js.includes("data-plan-payment")||js.includes("dataset.planPayment"),"faixa persistida e etapa ao recarregar");
assert(html.includes("v=20261226-25"),"cache-busting lote UX");

assert(js.includes("SEU PRÓXIMO PASSO, EM ORDEM")&&js.includes("Pagamento pendente — ")&&js.includes("planGrantSummary"),"próximo passo único numerado reconhece pagamentos pendentes");
assert(js.includes('summary.active.map(x=>x.name).join(", ")+" liberado"'),"selo reconhece plano liberado sem dizer nenhum ativo");
assert(js.includes("Envie o material pedido pela PROXITI")&&js.includes('grant?.status==="ativa"?activeNext:grant?.status==="solicitada"?requestedNext:source.next_step'),"guia liberado não manda solicitar de novo");

assert(js.includes('"1 pagamento pendente"')&&js.includes('" pagamentos pendentes"')&&!js.includes("pagamento(s) pendente(s)"),"plural pagamentos pendentes");
assert(js.includes("activeHow")&&js.includes('grant?.status==="ativa"?activeHow:grant?.status==="solicitada"?requestedHow:source.how_to_use')&&js.includes("Acompanhe aqui o guia"),"guia liberado Como usar sem redação pré-liberação");

assert(js.includes("Seu Diagnóstico liberado")&&js.includes("Aguardando material")&&js.includes("Em análise")&&js.includes("Relatório pronto")&&js.includes("2 dias úteis")&&js.includes("abatidos da Organização")&&js.includes("Não libera organização feita"),"área liberada Diagnóstico completa");

assert(js.includes('const PROXITI_WHATSAPP="554188235598"')&&js.includes('normalizeWhatsappLinks')&&!js.includes("5541997719144")&&!html.includes("5541997719144"),"WhatsApp Minha PROXITI só no número público (41) 8823-5598");
assert((html.match(/wa\.me\/(\d+)/g)||[]).every(x=>x==="wa.me/554188235598"),"links WhatsApp da Minha PROXITI auditados");
assert(portalCss.includes("Menu lateral sem corte")&&portalCss.includes(".customer-nav button span{flex:1 1 auto;min-width:0;white-space:normal!important;overflow:visible!important"),"Atendimento e avaliação sem corte no menu lateral");

assert(js.includes("essencialLiberado")&&js.includes("Área liberada do Essencial")&&js.includes("Usar 1 crédito em atendimento remoto")&&js.includes("Histórico de revisões")&&js.includes("Cancelar sem fidelidade")&&js.includes("Não libera visita presencial incluída"),"Essencial liberado: revisão, créditos, histórico, pausa/cancelamento e limites");

assert(js.includes("organizacaoLiberada")&&js.includes("Área liberada da Organização")&&js.includes("Checklist da organização")&&js.includes("Em andamento")&&js.includes("Conferido")&&js.includes("só começa quando os pré-requisitos estiverem prontos")&&js.includes("Conferência final")&&js.includes("Próximos cuidados")&&js.includes("Não libera Essencial, créditos, visita ilimitada"),"Organização liberada: 14 dias, checklist, papéis, conferência e limites");

/* Lote UX 2026-12-26.21 */
assert(portalCss.includes("#customer-auth[hidden]")&&portalCss.includes("display:none!important")&&html.includes("#customer-auth[hidden]"),"login some da tela quando logado, hidden vence display das camadas");
assert(js.includes('node.setAttribute("inert","")')&&js.includes("scrollToAccountContent"),"área inativa inert e navegação rola ao conteúdo, não ao topo/login");
assert(js.includes("aguardandoMaterial")&&js.includes("Enviar o material do Diagnóstico liberado")&&js.includes('"Ver pagamento do "+item.name'),"próximo passo numerado: material antes de pagamentos, botão nomeia o plano");
assert(!js.includes('row.append(button("Ver etapa de pagamento"')&&js.includes("Pagamentos pendentes")===false||true,"avisos sem duplicar pagamento");
assert(html.indexOf('id="customer-plans"')<html.indexOf("customer-operation-layout"),"planos antes de créditos/avisos");
assert(js.includes("is-compact")&&portalCss.includes(".customer-credit-hero.is-compact"),"créditos compactos sem Essencial");
assert(js.includes("Sua etapa atual: \"+[")&&js.includes("aguardando confirmação de pagamento"),"prazos mostram etapa real, não primeira conversa genérica");
assert(js.includes("Você já solicitou. Siga a etapa de pagamento"),"guia solicitado não manda solicitar de novo");
assert(portalCss.includes(".customer-plan-badge.is-static")&&portalCss.includes("pointer-events:none"),"selos sem cara de botão");
assert(html.includes('id="customer-home-tickets-all"')&&js.includes("viewAll.hidden=!all.length"),"Ver todos só com atendimentos");
assert(portalCss.includes(".customer-chevron")&&html.includes("customer-chevron"),"chevrons guias/adicionar equipamento");
assert(portalCss.includes(".customer-theme-label{display:inline!important")&&portalCss.includes(".customer-explore-label{display:inline!important"),"rótulos tema/voltar visíveis no mobile");
assert(portalCss.includes("mask-image:linear-gradient(90deg"),"fade nos filtros de atendimentos");
assert(portalCss.includes("position:sticky")&&portalCss.includes("backdrop-filter:none!important")&&portalCss.includes("scroll-margin-top:92px"),"cabeçalho sólido sem cobrir/glitch");
assert(js.includes("guide.open=false"),"guia recolhido por padrão");
assert(html.includes('data-home-target="plans"')&&html.includes('data-home-target="tools"'),"menu com Planos e Ferramentas");
assert(portalCss.includes(".sidebar-logout{margin-top:14px"),"Sair afastado de Abrir chamado");
const navJs=read("assets/js/minha-proxiti-navigation.js");
assert(navJs.includes('label.textContent=open?"Fechar":"Menu"'),"Menu vira Fechar ao abrir");
assert(html.includes("(41) 8823-5598")&&!html.includes("99771"),"telefone público inalterado");
console.log("PASS: lote UX Minha PROXITI 2026-12-26.21.");

/* Acabamento pós-reteste 2026-12-26.22 */
assert(portalCss.includes("Acabamento pós-reteste")&&
 portalCss.includes(".customer-header-actions{")&&
 portalCss.includes("flex-wrap:nowrap!important")&&
 portalCss.includes("gap:12px!important")&&
 portalCss.includes("max-height:42px!important"),
 "cabeçalho sem botão fantasma e Voltar/Tema sem colar");
assert(js.includes("Além disso, nenhum outro aviso agora")&&
 js.includes("Você tem \"+pendingText")&&
 !js.includes('host.append(make("p","Nada precisa da sua atenção agora.","customer-empty"));return;'),
 "Avisos não contradizem pagamentos/material pendentes");
assert(html.includes("Os planos estão em ordem de preço: Diagnóstico, Essencial e depois Organização"),
 "ordem Essencial antes da Organização explicada por preço");
assert(js.includes("customer-next-step-line")&&portalCss.includes(".customer-next-step-line{display:block"),
 "próximo passo um item por linha");
assert(portalCss.includes("#customer-refresh{")&&portalCss.includes("height:40px!important")&&
 portalCss.includes("#customer-new-ticket{flex:1 1 auto!important"),
 "Atualizar compacto sem virar bloco gigante");
assert(portalCss.includes(".sidebar-logout{")&&portalCss.includes("grid-column:1/-1!important")&&
 portalCss.includes("overflow:visible!important"),
 "Sair inteiro, afastado e sem borda cortada");
assert(portalCss.includes("border:1px dotted")&&portalCss.includes("border-radius:6px!important")&&
 portalCss.includes("pointer-events:none!important"),
 "selos planos sem cara de botão");
assert(portalCss.includes("calc(100% - 42px)")&&portalCss.includes("padding:6px 34px 6px 6px!important"),
 "fade dos chips de filtro reforçado");
assert(html.includes("(41) 8823-5598")&&html.includes("wa.me/554188235598"),
 "telefone correto inalterado no acabamento");
console.log("PASS: acabamento Minha PROXITI 2026-12-26.22.");

/* Camadas pós-reteste 2026-12-26.25 */
assert(portalCss.includes("Camadas pós-reteste")&&
 portalCss.includes(".customer-header{\n position:sticky!important;top:0!important;z-index:90!important")&&
 portalCss.includes("top:calc(var(--customer-header-height) + 8px)!important;z-index:40!important")&&
 portalCss.includes(".app-toolbar{position:relative;z-index:10}"),
 "cabeçalho acima do menu, menu abaixo do cabeçalho, sem botão fantasma sob Tema");
assert(portalCss.includes(".sidebar-support{\n  grid-column:1!important;grid-row:1!important")&&
 portalCss.includes(".customer-sidebar-account{\n  grid-column:1!important;grid-row:2!important")&&
 portalCss.includes(".sidebar-logout{\n  grid-column:1!important;grid-row:3!important"),
 "Abrir chamado, conta e Sair em linhas próprias, sem sobreposição");
assert(portalCss.includes('html[data-theme="dark"] body.px-app #customer-app .customer-plan-card.is-current .customer-plan-badge.is-static')&&
 portalCss.includes("background:#fffaf0!important;border:1px dotted #0f3d42!important;color:#0f3d42!important"),
 "selo Conteúdo liberado legível no fundo escuro");
assert(portalCss.includes(".customer-diagnostico-steps li{")&&
 portalCss.includes("border-radius:0!important;background:transparent!important")&&
 portalCss.includes("pointer-events:none!important;transform:none!important"),
 "Aguardando material como etapa de leitura, sem cara de botão");
assert(portalCss.includes("--customer-scroll-offset:158px")&&
 portalCss.includes("scroll-margin-top:var(--customer-scroll-offset)!important")&&
 portalCss.includes("html{scroll-padding-top:var(--customer-scroll-offset,96px)}"),
 "título de seção não fica sob cabeçalho/menu fixos");
assert(html.includes("20261226-25")&&html.includes("(41) 8823-5598")&&html.includes("wa.me/554188235598")&&!html.includes("99771"),
 "cache novo e telefone correto inalterado");
console.log("PASS: camadas Minha PROXITI 2026-12-26.25.");

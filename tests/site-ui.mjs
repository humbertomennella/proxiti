import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { Script } from "node:vm";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const exists = (path) => existsSync(new URL("../" + path, import.meta.url));
const publicPages = ["index.html","servicos/index.html","duvidas/index.html","privacidade/index.html","termos/index.html","contato-seguranca/index.html","404.html"];
const appPages = ["atendimento/index.html","minha-proxiti/index.html"];
const allHtml = [...publicPages, ...appPages, "cartao/index.html", "simulador/index.html"];

const cssVersion = (html) => html.match(/\/assets\/css\/proxiti-2026\.css\?v=([^"]+)/)?.[1];
const publicCssVersions = new Set([...publicPages, "atendimento/index.html"].map((page) => cssVersion(read(page))));
assert(publicCssVersions.size === 1 && !publicCssVersions.has(undefined), "Versões de cache CSS misturadas entre páginas públicas: " + [...publicCssVersions].join(", "));
for (const page of [...publicPages, ...appPages]) {
  const html = read(page);
  assert(cssVersion(html), page + " sem camada 2026");
  if (page === "minha-proxiti/index.html") assert(cssVersion(html) === "20261226-25", page + " fora do pacote Minha PROXITI");
  assert(html.includes("family=Fraunces") && html.includes("IBM+Plex+Mono"), page + " sem tipografia nova");
  assert(html.includes("/assets/icons/favicon.svg"), page + " sem logo oficial");
  assert(!html.includes("futuro.js") && !html.includes("efeitos-ia") && !html.includes("agente-demo"), page + " ainda carrega demo/efeitos antigos");
}
assert(read("cartao/index.html").includes('style.css?v=20261225-2'));
for (const token of ["--paper:#F6F0E4","--surface:#FFFCF5","--ink:#29241F","--petrol:#0F3D42","--orange:#A84314","--orange-signature:#C75B26"]) assert(read("assets/css/proxiti-2026.css").includes(token), "Paleta Araucária Editorial sem " + token);
assert(read("assets/css/proxiti-2026.css").includes("prefers-reduced-motion"));
assert(read("assets/css/proxiti-2026.css").includes("[hidden]{display:none!important}"));
for (const noteRule of [".clock-callout{",".owner-decision{",".callout{",".support-note{",".diagnostic-sample-note{"]) { const css2026 = read("assets/css/proxiti-2026.css"); const rule = css2026.slice(css2026.indexOf(noteRule), css2026.indexOf("}", css2026.indexOf(noteRule))); assert(rule.includes("color:var(--text)"), noteRule + " sem cor de texto explícita (contraste em card escuro)"); }

const home = read("index.html"), servicos = read("servicos/index.html"), duvidas = read("duvidas/index.html");
const termos = read("termos/index.html"), privacidade = read("privacidade/index.html");
for (const required of [
  "A PROXITI organiza a tecnologia da sua empresa","e resolve os problemas técnicos quando eles aparecem.",
  "Quero organizar minha empresa","Preciso de suporte técnico",'id="consultoria"','id="suporte-tecnico"',
  "1 · Consultoria","2 · Suporte técnico","Organizar a empresa antes que a bagunça vire prejuízo.","Problema técnico? A PROXITI resolve.",
  "imobiliárias independentes, advocacia e corretoras de seguros independentes","3 a 12 pessoas",
  "Diagnóstico — R$ 149","Organização em 14 dias","Acompanhamento mensal — R$ 399/mês",
  "Revisão mensal de 45–60 min da PROXITI","1 crédito não usado acumula para o ciclo seguinte","aviso 7 dias antes de expirar",
  "Como a PROXITI trabalha","Exemplo do diagnóstico","Exemplo com dados fictícios","Os problemas encontrados variam conforme as informações da sua empresa",
  "A PROXITI executa os itens técnicos aprovados","cerca de 1 a 2 horas distribuídas nos 14 dias","Tempo e custo provável","Ferramentas prováveis","Item não verificado neste exemplo",
  "curso de Segurança da Informação da Bradesco","bootcamp de Cibersegurança DIO/Santander está em andamento",
  "Atendimento 24h, todos os dias","Agora","Hoje","Pode esperar","4 horas úteis","Primeiro mês, somado","R$ 1.333–1.378","R$ 1.988–2.078","R$ 2.088–2.228",
  "confirmação humana","Confirmação não é resolução","Sem fidelidade: cancele para o ciclo seguinte",
  "Plano mensal Essencial","R$ 399<small>/mês</small>","R$ 598","teto de preço aprovado",
  "Preciso de suporte ou conserto","WhatsApp, Instagram e portal dependem de um corretor",
  "a partir de R$ 129","a partir de R$ 199","mediante disponibilidade e confirmação prévia","R$ 299/h",
  "R$ 149","R$ 899","R$ 1.499","R$ 399",
  "relatório com os problemas em ordem de prioridade, em até 2 dias úteis após o material completo",
  "abatido da organização se contratar em até 15 dias",
  "(41) 8823-5598",'id="formulario"',"Registrar pedido e gerar protocolo"
]) assert(home.includes(required), "Home sem: " + required);
for (const required of [
  "Duas portas, uma mesa. Você escolhe o que precisa.","1 · Consultoria: organizar a empresa","2 · Suporte técnico: resolver o problema",
  "Diagnóstico: saber onde está o risco.","Organização em 14 dias: a PROXITI faz, você aprova.",
  "relatório de 1 página","R$ 528","R$ 598","a partir de R$ 179","a partir de R$ 249","R$ 149/h",
  "R$ 399/mês, sem fidelidade","Atendimento 24h, todos os dias",
  "Formalização","Ver amostra ilustrativa do diagnóstico"
]) assert(servicos.includes(required), "Serviços sem: " + required);
assert(duvidas.indexOf('id="faq-formato"') < duvidas.indexOf('id="faq-ia"'));
for (const required of ["R$ 149","R$ 899","R$ 1.499","R$ 399/mês","Janela aberta para janeiro de 2027","15 dias","crédito de R$ 100 registrado"])
  assert(termos.includes(required), "Termos sem: " + required);
assert(privacidade.includes("contador próprio e agregado"));
assert(privacidade.includes("A IA faz a primeira leitura do pedido")); assert(privacidade.includes("Só pedimos o necessário"));

const forbiddenPublic = ["sessões de até 30 min incluídas","não somam 8 interações","R$ 479–649","cenário enxuto","cenário completo","sem plantão garantido","plantão garantido","plantão humano","Não prometemos humano 24h","Sábado, das 9h às 18h","confirmação ou negativa","próximo dia útil","Primeira resposta humana em até 4 horas úteis","sem urgência garantida","urgência garantida","data-open-checkup","checkup-modal","2 sessões remotas simples","2 remotos simples incluídos","terceiro remoto simples","3–5 horas da empresa","2–3 horas de revisão","executar os roteiros","executar as tarefas combinadas","executado pela empresa","feito pela empresa","executa os itens técnicos aprovados o roteiro","primeira resposta/primeira resposta","Casa Organizada","Raio-X Digital","R$ 99","mini-mapa","triagem gratuita assíncrona","Clínica Sorriso","demonstração do piloto","88235-5598","implantação guiada","Seu responsável executa","Ainda não enviamos aviso por e-mail","fase de validação","se houver técnico","não acumulativos","fora do horário comercial","Pedir qualificação gratuita","Quando alguém sai, a empresa não pode sair junto","As chaves são suas","continuidade digital","Curitiba aberta. Empresa no comando.","Mapa Vivo","implantação assistida","Implantação assistida"];
for (const page of allHtml) {
  const html = read(page);
  for (const bad of forbiddenPublic) assert(!html.includes(bad), page + " ainda promove oferta antiga: " + bad);
}
assert(!home.includes("/simulador/") && !servicos.includes("/simulador/"));
for (const page of [home, servicos, duvidas, termos]) {
  assert(!page.includes("3 a 15 pessoas") && !page.includes("Limite de chamados declarado"), "Público/mensal antigo ainda publicado");
  assert(!page.includes("Humberto conduz") && !page.includes("Quem conduz"), "Marca personalizada em Humberto");
}
assert(home.includes('name="contato_preferido"') && home.includes('value="whatsapp"') && home.includes('value="email"'));
assert(home.includes('id="sintoma" name="sintoma" maxlength="1800" placeholder=') && !home.includes('id="sintoma" name="sintoma" minlength'));
assert(home.includes('class="field field-full form-optional"') && home.includes("Detalhes opcionais") && home.includes('id="equipamento" name="pessoas">'));
assert(read("simulador/index.html").includes("url=/servicos/"));
assert(!read("sitemap.xml").includes("/simulador/"));
assert(!read("sitemap.xml").includes("/minha-proxiti/"));
assert(!read("sitemap.xml").includes("/cartao/"));

for (const required of [
  'id="pre-diagnostico-form"','id="triage-status"','name="segmento"',
  'value="Imobiliária independente"','value="Escritório profissional pequeno"','value="Corretora de seguros independente"',
  'id="solicitante-nome"','id="empresa"','id="solicitante-email"',
  'id="solicitante-telefone"','id="equipamento"','name="pessoas"',
  'id="area"','id="sintoma"','name="company_website"','name="privacidade"',
  'id="map-context-summary"','id="map-context-list"','class="triage-wrap"'
]) assert(home.includes(required), "Formulário sem: " + required);
const requests = read("assets/js/site-requests.js");
for (const required of ['action: "create"','source: "form"',"company_website","privacy_accepted","proxiti_ticket_","Pedido PROXITI:",'accept: "application/json"','"content-type": "application/json"',"apikey: cfg.publishableKey"])
  assert(requests.includes(required), "site-requests sem: " + required);
assert(!requests.includes("mini-mapa") && !requests.includes("Usuário doméstico"));

const atendimento = read("atendimento/index.html");
for (const id of ["support-start","start-submit","support-name","support-email","support-subject","support-company","support-consent","support-description","support-conversation","customer-messages","customer-reply","customer-reply-text","reply-submit","close-ticket","conversation-closed","customer-new-chat","support-lost","support-feedback","online-status","customer-sound-toggle"])
  assert(atendimento.includes(`id="${id}"`), "Atendimento sem #" + id);
assert(!atendimento.includes("data-agente-demo"));
assert(atendimento.includes("support-embed-theme"));
const portal = read("minha-proxiti/index.html");
for (const id of ["customer-login-form","customer-signup-form","customer-recovery-form","customer-reset-form","customer-activate-form","customer-link-ticket-form","customer-message-form","customer-device-form","customer-preference-form","customer-rating-form","customer-profile-form"])
  assert(portal.includes(`id="${id}"`), "Portal sem #" + id);
assert(!portal.includes("analytics.js"));
assert(!portal.includes("customer-magic-form") && !portal.includes("Enviar link para entrar"), "Login sem senha voltou ao portal");

const analytics = read("assets/js/analytics.js");
assert(analytics.includes('"/atendimento/"') && analytics.includes('"/cartao/"'));
assert(!analytics.includes("/simulador/"));
for (const bad of ["document.cookie","localStorage","sessionStorage","userAgent","referrer"])
  assert(!analytics.includes(bad), "Analytics não pode usar " + bad);

assert(!home.includes('data-banana-file="01_reuniao_mapa_acesso_curitiba.jpg"'), "Foto genérica voltou ao hero");
assert(read("assets/css/proxiti-2026.css").includes("11-textura-araucaria-mapa.svg"), "Textura araucária fora da campanha");
assert(servicos.includes('data-banana-file="02_diagnostico_digital_mesa.jpg"'));
assert(servicos.includes('data-banana-file="03_configuracao_seguranca_contas.jpg"'));
assert(servicos.includes('data-banana-file="04_entrada_saida_acessos.jpg"'));
assert(servicos.includes('data-banana-file="05_verificacao_backup_restaurado.jpg"'));
assert(servicos.includes('data-banana-file="06_revisao_digital_mensal.jpg"'));
for (const asset of ["assets/icons/proxiti-icons.svg","assets/illustrations/mapa-continuidade.svg","assets/illustrations/diagnostico-evidencias.svg","assets/illustrations/implantacao-guiada.svg","assets/illustrations/acompanhamento-mensal.svg","assets/og-proxiti.svg"]) {
  assert(exists(asset), asset + " ausente");
  assert(read(asset).includes("<svg"), asset + " não é SVG");
}
assert(read("ASSETS.md").includes("04-entrada-saida-acessos.svg"));
assert(read("ASSETS.md").includes("05_verificacao_backup_restaurado.jpg"));
assert(read("ASSETS.md").includes("07-og-proxiti"));
for (const asset of ["assets/photos/01-hero-continuidade.svg","assets/photos/02-diagnostico-evidencias.svg","assets/photos/03-implantacao-guiada.svg","assets/photos/04-entrada-saida-acessos.svg","assets/photos/05-backup-restauracao.svg","assets/photos/06-acompanhamento-mensal.svg","assets/photos/08-atendimento-assincrono.svg","assets/photos/09-portal-cliente.svg","assets/photos/10-pagina-404.svg","assets/photos/11-textura-araucaria-mapa.svg"]) {
  assert(exists(asset), asset + " ausente");
  const svg = read(asset);
  assert(svg.includes("data:image/jpeg;base64,"), asset + " sem JPEG Banana incorporado");
  assert(svg.length < 320000, asset + " pesado demais: " + svg.length);
}

assert(read("assets/photos/07-og-proxiti.svg").includes("Tecnologia organizada.") && read("assets/photos/07-og-proxiti.svg").includes("#0F3D42") && !read("assets/photos/07-og-proxiti.svg").includes("data:image/jpeg"));
for (const asset of ["assets/brand/simbolo-principal.svg","assets/brand/simbolo-favicon-avatar.svg","assets/brand/simbolo-mono-claro.svg","assets/brand/simbolo-mono-escuro.svg","assets/brand/simbolo-sobre-escuro.svg","assets/brand/logo-horizontal.svg","assets/brand/logo-horizontal-escura.svg","assets/brand/logo-empilhada.svg"]) assert(exists(asset) && read(asset).includes("<svg"), asset + " ausente");
for (const required of ["Tecnologia organizada.","Problema resolvido.","Cada coisa tem dono, lugar e próximo passo","Sem pedir sua senha","Imobiliárias","Advocacia","Corretoras de seguros","pro-XÍ-ti","Grafia: PROXITI, com X e TI no final","data-audience-tabs","id=\"duvidas-frequentes\""]) assert(home.includes(required), "Mesa sem: " + required);
for (const required of [
  'id="mapa-vivo"','data-px-map','Confira em 1 minuto','O que está desorganizado na sua empresa?','Uma pessoa saiu',
  'O canal da empresa está no celular de uma pessoa','Nunca testei o backup','Acesso aberto','Canal em conta pessoal','Restauração não provada','Consequência prática',
  'O que a PROXITI faz','O que seu responsável aprova','Evidência de correção','data-px-map-symptoms','Sua prioridade',
  '/assets/css/mapa-vivo.css?v=20261226-10','/assets/js/mapa-vivo.js?v=20261225-2',
  'href="#formulario" data-px-map-result-cta>Levar minhas prioridades ao formulário'
]) assert(home.includes(required), "Conferência rápida sem: " + required);
assert(home.indexOf('id="inicio"') < home.indexOf('id="publicos"') && home.indexOf('id="publicos"') < home.indexOf('id="mapa-vivo"'));
assert(home.indexOf('id="mapa-vivo"') < home.indexOf('id="consultoria"') && home.indexOf('id="consultoria"') < home.indexOf('id="suporte-tecnico"') && home.indexOf('id="suporte-tecnico"') < home.indexOf('id="como-funciona"') && home.indexOf('id="como-funciona"') < home.indexOf('id="precos"') && home.indexOf('id="precos"') < home.indexOf('id="amostra-diagnostico"') && home.indexOf('id="amostra-diagnostico"') < home.indexOf('id="duvidas-frequentes"') && home.indexOf('id="duvidas-frequentes"') < home.indexOf('id="contato"')); assert(!home.includes('id="sinais"'));
assert(!home.includes('id="para-quem"') && !home.includes('<strong>2 / mês</strong>'));
assert((home.match(/class="px-map-scenario"/g) || []).length === 3);
assert((home.match(/class="px-map-node /g) || []).length === 18);
const mapaCss = read("assets/css/mapa-vivo.css"), mapaJs = read("assets/js/mapa-vivo.js");
for (const bad of ["body:has","html:has","scroll-behavior",".px-map-page"])
  assert(!mapaCss.includes(bad), "Mapa Vivo CSS global proibido: " + bad);
for (const bad of ["fetch(","XMLHttpRequest","eval(","innerHTML","localStorage","sessionStorage","document.cookie"])
  assert(!mapaJs.includes(bad), "Mapa Vivo JS proibido: " + bad);
assert(mapaCss.includes("prefers-reduced-motion") && mapaCss.includes("forced-colors"));
assert(mapaJs.includes("aria-current") && mapaJs.includes("hashchange") && mapaJs.includes("role=\"status\"") === false);
assert(home.includes('role="status" aria-live="polite"'));

for (const name of ["main.js","mapa-vivo.js","chat-widget.js","site-requests.js","analytics.js"])
  new Script(read("assets/js/" + name), { filename: name });
assert(read("assets/js/main.js").includes('localStorage.getItem("proxiti-theme-v5")'));
assert(!read("assets/js/main.js").includes("data-carousel"));

const manifest = JSON.parse(read("site.webmanifest"));
assert(manifest.description.includes("imobiliárias, advocacia e corretoras de seguros"));
assert(manifest.icons.some((icon) => icon.src === "/assets/icons/favicon.svg" && icon.type === "image/svg+xml"));
assert(manifest.theme_color === "#0F3D42" && manifest.background_color === "#F6F0E4");
assert(read(".well-known/security.txt").includes("mailto:contato.proxiti@gmail.com"));
for (const page of publicPages) {
  const html = read(page);
  assert(html.includes('rel="canonical"'), page + " sem canonical");
  assert(html.includes("assets/photos/07-og-proxiti.svg"), page + " sem OG Banana");
}

for (const page of [home, servicos, duvidas, termos, atendimento, read("cartao/index.html")]) {
  for (const bad of ["Verificar encaixe","Começar pela qualificação","Começar a qualificação","prazo humano conforme","conforme nível e disponibilidade","Não atendemos urgência ou conserto","Sem urgência, conserto, visita","se houver técnico","sem promessa vazia","prazo inventado","empurrar pacote","vender errado"])
    assert(!page.includes(bad), "Coerência quebrada: " + bad);
}
assert(home.includes('href="/?necessidade=suporte#formulario"'));
assert(requests.includes('applyDoorNeed') && requests.includes('need === "suporte"') && requests.includes('need === "consultoria"') && requests.includes('[data-door]'));
assert(requests.includes("Abrir WhatsApp com este resumo") && requests.includes("Registrar pedido e gerar protocolo") && requests.includes("Referência local desta conversa") && requests.includes("não é protocolo") && requests.includes("pedido comum (Pode esperar) recebe resposta humana em até 4 horas úteis") && requests.includes("Canal preferido de resposta"));
assert(termos.includes("não tem fidelidade") && termos.includes("Resposta e agendamento não são garantia de resolução"));
assert(privacidade.includes("lista de acessos e equipamentos da sua empresa é tratada como documento sensível"));
assert(!home.includes("Pedir qualificação gratuita"), "CTA genérico voltou"); assert((home.match(/Falar com a PROXITI/g) || []).length <= 7, "Home com CTAs repetidos demais");
for (const required of ["Resolver agora","Reduzir risco","data-px-map-result-list","Leitura em 20 segundos","Ferramentas mensais prováveis","Ver os 4 achados","crédito de R$ 100 registrado","14 dias corridos após contrato aceito"])
  assert(home.includes(required), "Home lote completo sem: " + required);
for (const required of ["Atendimento 24h, todos os dias","confirmação humana em até 2h das 7h às 23h, todos os dias; de madrugada, até 9h","teto típico de 2 horas a partir de","Até 5 pessoas","6 a 12 pessoas","CRM e arquivos pesados","R$ 434–479/mês","R$ 489–579/mês","R$ 589–719/mês","Agenda aberta para janeiro de 2027","atualizado em 25/12/2026","Registrar pedido e gerar protocolo","curso de Segurança da Informação da Bradesco","bootcamp de Cibersegurança DIO/Santander está em andamento"])
  assert(home.includes(required), "Home lote final sem: " + required);
for (const required of ["45–60 minutos de trabalho da PROXITI","relatório de 1 página em até 2 dias úteis","Atendimento 24h, todos os dias","janela aberta para janeiro de 2027","Formatação só com backup confirmado"])
  assert(servicos.includes(required), "Serviços linguagem simples sem: " + required);
assert(duvidas.includes('id="faq-revisao"') && duvidas.includes('id="faq-agenda"'));
for (const page of allHtml) {
  const html = read(page);
  assert(!html.includes("Chat e chamado"), page + " ainda usa Chat e chamado");
  assert(!html.includes("Formatação sem backup"), page + " ainda vende formatação sem backup");
}
assert(!home.includes('value="Imobiliária independente" checked'), "Perfil voltou pré-marcado");
for (const id of ["solicitante-nome-error","empresa-error","area-error","solicitante-email-error","solicitante-telefone-error","privacidade-error"])
  assert(home.includes(`id="${id}"`), "Formulário sem erro inline " + id);
assert(requests.includes("validateField") && requests.includes("aria-invalid"));
assert(mapaJs.includes("priorityRisco") && mapaJs.includes("priorityAgora") && mapaJs.includes("replaceChildren"));
assert(!read("assets/js/main.js").includes('other.open = false'), "FAQ voltou a fechar respostas vizinhas");

assert(!home.includes("hero-paths") && !home.includes("hero-proof"), "Hero burocrático voltou");
assert(home.indexOf('id="inicio"') < home.indexOf('id="publicos"') && home.indexOf('id="mapa-vivo"') < home.indexOf('id="consultoria"'));
assert(servicos.includes('id="relatorio-mensal"') && servicos.includes('id="precos-avulsos"'));
assert(!home.includes("support-prices"), "Tabela completa voltou duplicada na home");
assert(mapaJs.includes("copiedToForm") && mapaJs.includes("data-effort") === false && home.includes("data-effort="));
assert(!mapaJs.includes("`${index + 2}. ${box.dataset.title}`"), "Numeração duplicada do Mapa voltou");
for (const page of [home, servicos, duvidas, termos, atendimento, portal]) {
  assert(!page.includes("não acumulativos"), "Regra antiga de créditos voltou");
  assert(!page.includes("fora do horário comercial"), "Recuo percebido do 24h voltou");
}
for (const required of ["Diagnóstico com achados priorizados","<span>R$ 149</span> · abatido em 15 dias","abatido da organização se contratar em até 15 dias","Confirmação não é resolução","crédito de R$ 100 registrado","primeira hora perde o acréscimo de urgência","Um problema encontrado vira tarefa com responsável e data","Sem Essencial","Com Essencial","Bitwarden","Google Workspace","Backblaze","Os 14 dias começam quando está tudo pronto para começar","Exemplo fictício · dados inventados","E-mail gera protocolo","Problema principal já preenchido pela conferência acima"])
  assert(home.includes(required), "Home linguagem simples sem: " + required);
assert(home.includes('value="email" checked'), "E-mail/protocolo deve ser padrão");
assert(read("assets/css/proxiti-2026.css").includes("@media(min-width:821px) and (max-width:1180px)"), "Nav desktop some em notebook");
for (const required of ["crédito de R$ 100 registrado","R$ 934–1.819","R$ 1.333–2.228"])
  assert(servicos.includes(required), "Serviços linguagem simples sem: " + required);
assert(duvidas.includes('id="faq-contingencia"') && duvidas.includes('id="faq-ferramentas"'));
assert(termos.includes("crédito de R$ 100 registrado"));
const visualCss = read("assets/css/proxiti-2026.css"), mainJs = read("assets/js/main.js");
assert(home.includes('data-release="2026-12-27.1"') && cssVersion(home) === [...publicCssVersions][0]);
assert(!home.includes("campaign-orbit"), "Arco decorativo gigante voltou ao hero");
assert(home.includes("mesa-hero") && home.includes("mesa-panel") && home.includes("simbolo-sobre-escuro.svg") && !home.includes("campaign-hero-visual") && !home.includes("01-hero-continuidade.svg") && !home.includes("08-atendimento-assincrono.svg"));
assert((home.match(/class="mesa-door"/g) || []).length === 2 && home.includes("<span>R$ 149</span> · abatido em 15 dias") && home.includes("<span>desde R$ 129</span> · <span>visita desde R$ 199</span>"));
assert(!home.includes("mesa-24h") && home.indexOf("id=\"publicos\"") < home.indexOf("support-levels") && home.includes("Confirmação não é resolução."));
for (const required of [".desktop-nav a{padding:9px 10px", "white-space:nowrap", ".mesa-hero h1{max-width:10ch", "letter-spacing:-.032em", ".mesa-door-copy b{", "color:var(--orange)", ".mesa-24h-grid{display:grid", ".floating-chat-label{position:absolute;width:1px", "main [id],section[id],article[id],div[id]{scroll-margin-top:92px}", ".sample-badge{width:auto;white-space:normal"])
  assert(visualCss.includes(required), "Correção visual PR #116 sem: " + required);
for (const required of ["alignHashTarget", "document.fonts?.ready", 'window.addEventListener("hashchange"', "window.setTimeout(alignCurrentHash, 1000)"])
  assert(mainJs.includes(required), "Âncora robusta sem: " + required);
console.log("PASS: Duas portas, uma mesa; paleta/grafia, públicos, preços, formulário, Essencial, 24h com compensação e contingência.");

assert(read("assets/css/proxiti-2026.css").includes("Refinamento mobile real 360–430px") && read("assets/css/proxiti-2026.css").includes(".mesa-hero h1{max-width:11ch;font-size:2.38rem") && read("assets/css/proxiti-2026.css").includes(".mesa-door-copy b span{white-space:nowrap}") && home.includes("<span>desde R$ 129</span>"));
assert(read("assets/css/proxiti-2026.css").includes(".header-actions{margin-left:auto;justify-content:flex-end") && read("assets/css/proxiti-2026.css").includes(".header-actions .icon-button{display:inline-grid"));

assert(home.includes("scrollRestoration")&&home.includes("account-button")&&!home.includes("<span>Minha PROXITI</span>")&&home.includes('aria-label="Entrar na Minha PROXITI"'),"rolagem topo e conta só ícone");

assert(visualCss.includes("Botão Minha PROXITI só ícone 2026-12-26.5") && visualCss.includes(".header-actions .account-button{width:44px;height:44px") && visualCss.includes("border-radius:50%") && visualCss.includes("text-decoration:none}"), "Botão Minha PROXITI voltou texto/oval/sublinhado");

{const css=read("assets/css/proxiti-2026.css"),mapa=read("assets/css/mapa-vivo.css");
 assert(css.includes("#implantacao .card")&&css.includes(".section-dark .essencial-proof--dark p")&&css.includes(".section-dark strong"),"contraste implantação/petróleo");
 assert(mapa.includes(".px-map-qualification a.text-link[data-px-map-result-cta]{color:#FFFCF5")&&mapa.includes('html[data-theme="dark"] .px-map-qualification a.text-link[data-px-map-result-cta]'),"CTA prioridades legível sobre petróleo claro/escuro");}

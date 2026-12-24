import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { Script } from "node:vm";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const exists = (path) => existsSync(new URL("../" + path, import.meta.url));
const publicPages = ["index.html","servicos/index.html","duvidas/index.html","privacidade/index.html","termos/index.html","contato-seguranca/index.html","404.html"];
const appPages = ["atendimento/index.html","minha-proxiti/index.html"];
const allHtml = [...publicPages, ...appPages, "cartao/index.html", "simulador/index.html"];

for (const page of [...publicPages, ...appPages]) {
  const html = read(page);
  assert(html.includes("/assets/css/proxiti-2026.css?v=20261223-8"), page + " sem camada 2026");
  assert(html.includes("family=Fraunces") && html.includes("IBM+Plex+Mono"), page + " sem tipografia nova");
  assert(html.includes("/assets/icons/favicon.svg"), page + " sem logo oficial");
  assert(!html.includes("futuro.js") && !html.includes("efeitos-ia") && !html.includes("agente-demo"), page + " ainda carrega demo/efeitos antigos");
}
assert(read("cartao/index.html").includes('style.css?v=20261223-3'));
assert(read("assets/css/proxiti-2026.css").includes("--petrol:#123f3c"));
assert(read("assets/css/proxiti-2026.css").includes("prefers-reduced-motion"));
assert(read("assets/css/proxiti-2026.css").includes("[hidden]{display:none!important}"));

const home = read("index.html"), servicos = read("servicos/index.html"), duvidas = read("duvidas/index.html");
const termos = read("termos/index.html"), privacidade = read("privacidade/index.html");
for (const required of [
  "imobiliárias e escritórios de 3 a 12 pessoas em Curitiba",
  "3 a 12 pessoas","Revisão mensal de 45–60 min da PROXITI","4 créditos mensais de atendimento remoto simples de até 30 min, não acumulativos",
  "Como a PROXITI conduz","Amostra do diagnóstico","Exemplo ilustrativo, com dados fictícios e anonimizados","Os achados variam conforme o material analisado",
  "Não sabe o tamanho do problema?","Diagnóstico de R$ 149 · relatório priorizado","Organizar acessos e backup","Implantação de R$ 899 ou R$ 1.499 após diagnóstico e proposta","Suporte ou conserto","A PROXITI executa os itens técnicos aprovados","Seu tempo estimado: 1–2 horas para aprovações e validações","Tempo e custo provável","Ferramentas prováveis","Item não verificado neste exemplo","curso de Segurança da Informação da Bradesco concluído","bootcamp de Cibersegurança DIO/Santander em andamento, ainda não concluído",
  "Retorno em até 4 horas úteis","Atendimento 24h, todos os dias","Quando alguém sai, a","não pode sair junto","a porta é a mesma","Agora","Hoje","Pode esperar",
  "Confirmação humana","Agendamento","Resolução","Sem fidelidade: cancele para o ciclo seguinte",
  "Essencial com revisão e 4 créditos remotos","quinto remoto simples","R$ 528","R$ 598","você aprova um teto",
  "Preciso de suporte ou conserto","WhatsApp, Instagram e portal dependem de um corretor",
  "a partir de R$ 129","a partir de R$ 179","a partir de R$ 199","a partir de R$ 249","R$ 149/h","a partir de R$ 299/h",
  "R$ 149","R$ 899","R$ 1.499","R$ 399",
  "Relatório em até 2 dias úteis após material completo",
  "abatido da implantação se contratar em até 15 dias",
  "(41) 8823-5598","contato.proxiti@gmail.com"
]) assert(home.includes(required), "Home sem: " + required);
for (const required of [
  "Qualificação objetiva antes da proposta","Retorno humano em até 4 horas úteis",
  "Implantação assistida: a PROXITI executa, você aprova.",
  "R$ 399/mês, sem fidelidade","Atendimento 24h, todos os dias","confirmação humana pelo nível do caso",
  "Formalização antes do pagamento","Ver amostra ilustrativa do diagnóstico"
]) assert(servicos.includes(required), "Serviços sem: " + required);
assert(duvidas.indexOf('id="faq-formato"') < duvidas.indexOf('id="faq-ia"'));
for (const required of ["R$ 149","R$ 899","R$ 1.499","R$ 399/mês","Agenda aberta para janeiro de 2027","15 dias","1 remoto simples adicional"])
  assert(termos.includes(required), "Termos sem: " + required);
assert(privacidade.includes("contador próprio e agregado"));
assert(privacidade.includes("assistente automático faz primeira leitura")); assert(privacidade.includes("acesso mínimo"));

const forbiddenPublic = ["atendimentos humanos","sessões de até 30 min incluídas","remotos simples incluídos","não somam 8 interações","R$ 479–649","cenário enxuto","cenário completo","sem plantão garantido","plantão garantido","plantão humano","Não prometemos humano 24h","Sábado, das 9h às 18h","confirmação ou negativa","próximo dia útil. Em horário comercial","Primeira resposta humana em até 4 horas úteis","sem urgência garantida","urgência garantida","data-open-checkup","checkup-modal","2 sessões remotas simples","2 remotos simples incluídos","terceiro remoto simples","3–5 horas da empresa","2–3 horas de revisão","executar os roteiros","executar as tarefas combinadas","executado pela empresa","feito pela empresa","executa os itens técnicos aprovados o roteiro","primeira resposta/primeira resposta","Casa Organizada","Raio-X Digital","R$ 99","mini-mapa","triagem gratuita assíncrona","Clínica Sorriso","demonstração do piloto","88235-5598","implantação guiada","resposta até o próximo dia útil","Seu responsável executa","Ainda não enviamos aviso por e-mail","fase de validação","se houver técnico"];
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
  'value="Imobiliária independente"','value="Escritório profissional pequeno"',
  'id="solicitante-nome"','id="empresa"','id="solicitante-email"',
  'id="solicitante-telefone"','id="equipamento"','name="pessoas"',
  'id="area"','id="sintoma"','name="company_website"','name="privacidade"',
  'id="map-context-summary"','id="map-context-list"','class="triage-wrap"'
]) assert(home.includes(required), "Formulário sem: " + required);
const requests = read("assets/js/site-requests.js");
for (const required of ['action: "create"','source: "form"',"company_website","privacy_accepted","proxiti_ticket_","Qualificação PROXITI:",'accept: "application/json"','"content-type": "application/json"',"apikey: cfg.publishableKey"])
  assert(requests.includes(required), "site-requests sem: " + required);
assert(!requests.includes("mini-mapa") && !requests.includes("Usuário doméstico"));

const atendimento = read("atendimento/index.html");
for (const id of ["support-start","start-submit","support-name","support-email","support-subject","support-company","support-consent","support-description","support-conversation","customer-messages","customer-reply","customer-reply-text","reply-submit","close-ticket","conversation-closed","customer-new-chat","support-lost","support-feedback","online-status","customer-sound-toggle"])
  assert(atendimento.includes(`id="${id}"`), "Atendimento sem #" + id);
assert(!atendimento.includes("data-agente-demo"));
assert(atendimento.includes("support-embed-theme"));
const portal = read("minha-proxiti/index.html");
for (const id of ["customer-login-form","customer-magic-form","customer-signup-form","customer-recovery-form","customer-reset-form","customer-activate-form","customer-link-ticket-form","customer-message-form","customer-device-form","customer-preference-form","customer-rating-form","customer-profile-form"])
  assert(portal.includes(`id="${id}"`), "Portal sem #" + id);
assert(!portal.includes("analytics.js"));

const analytics = read("assets/js/analytics.js");
assert(analytics.includes('"/atendimento/"') && analytics.includes('"/cartao/"'));
assert(!analytics.includes("/simulador/"));
for (const bad of ["document.cookie","localStorage","sessionStorage","userAgent","referrer"])
  assert(!analytics.includes(bad), "Analytics não pode usar " + bad);

for (const file of ["01_reuniao_mapa_acesso_curitiba.jpg"])
  assert(home.includes(`data-banana-file="${file}"`), "Home sem slot " + file);
assert(servicos.includes('data-banana-file="02_diagnostico_digital_mesa.jpg"'));
assert(servicos.includes('data-banana-file="03_configuracao_seguranca_contas.jpg"'));
assert(servicos.includes('data-banana-file="04_entrega_chaves_acessos.jpg"'));
assert(servicos.includes('data-banana-file="05_verificacao_backup_restaurado.jpg"'));
assert(servicos.includes('data-banana-file="06_revisao_digital_mensal.jpg"'));
for (const asset of ["assets/icons/proxiti-icons.svg","assets/illustrations/mapa-continuidade.svg","assets/illustrations/diagnostico-evidencias.svg","assets/illustrations/implantacao-guiada.svg","assets/illustrations/acompanhamento-mensal.svg","assets/og-proxiti.svg"]) {
  assert(exists(asset), asset + " ausente");
  assert(read(asset).includes("<svg"), asset + " não é SVG");
}
assert(read("ASSETS.md").includes("04_entrega_chaves_acessos.jpg"));
assert(read("ASSETS.md").includes("05_verificacao_backup_restaurado.jpg"));
assert(read("ASSETS.md").includes("07_banner_hero_continuidade_1200x630.jpg"));
for (const asset of ["assets/photos/01-hero-continuidade.svg","assets/photos/02-diagnostico-evidencias.svg","assets/photos/03-implantacao-guiada.svg","assets/photos/04-entrada-saida-acessos.svg","assets/photos/05-backup-restauracao.svg","assets/photos/06-acompanhamento-mensal.svg","assets/photos/07-og-proxiti.svg","assets/photos/08-atendimento-assincrono.svg","assets/photos/09-portal-cliente.svg","assets/photos/10-pagina-404.svg","assets/photos/11-textura-araucaria-mapa.svg"]) {
  assert(exists(asset), asset + " ausente");
  const svg = read(asset);
  assert(svg.includes("data:image/jpeg;base64,"), asset + " sem JPEG Banana incorporado");
  assert(svg.length < 320000, asset + " pesado demais: " + svg.length);
}

for (const required of [
  'id="mapa-vivo"','data-px-map','Mapa Vivo da Continuidade','Uma pessoa saiu',
  'O canal da empresa está no celular de uma pessoa','Nunca testei o backup','Acesso aberto','Canal em conta pessoal','Restauração não provada','Consequência prática',
  'O que a PROXITI faz','O que seu responsável aprova','Evidência de correção','data-px-map-symptoms','Marque o que acontece hoje','Sua prioridade',
  '/assets/css/mapa-vivo.css?v=20261223-7','/assets/js/mapa-vivo.js?v=20261223-7',
  'href="#contato" data-px-map-result-cta>Levar prioridades ao formulário'
]) assert(home.includes(required), "Mapa Vivo sem: " + required);
assert(home.indexOf('id="inicio"') < home.indexOf('id="mapa-vivo"'));
assert(home.indexOf('id="mapa-vivo"') < home.indexOf('id="como-funciona"')); assert(!home.includes('id="sinais"'));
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
assert(manifest.description.includes("imobiliárias e escritórios pequenos"));
assert(manifest.icons.some((icon) => icon.src === "/assets/icons/favicon.svg" && icon.type === "image/svg+xml"));
assert(manifest.theme_color === "#123f3c");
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
assert(home.includes('href="/?necessidade=suporte#contato"'));
assert(requests.includes('necessidade") === "suporte"') && requests.includes('areaSelect.value = "Preciso de suporte ou conserto"'));
assert(requests.includes("Abrir conversa no WhatsApp com resumo") && requests.includes("Enviar pedido e gerar protocolo") && requests.includes("Referência local desta conversa") && requests.includes("não é protocolo") && requests.includes("Retorno humano em até 4 horas úteis") && requests.includes("Canal preferido de resposta"));
assert(termos.includes("não tem fidelidade") && termos.includes("Resposta e agendamento não são garantia de resolução"));
assert(privacidade.includes("mapa de acessos é tratado como documento sensível"));
assert((home.match(/Pedir qualificação gratuita/g) || []).length <= 6, "Home com CTAs repetidos demais");
for (const required of ["Resolver agora","Reduzir risco","data-px-map-result-list","Leitura em 20 segundos","Pilha mensal provável","Ver os 4 achados","1 remoto simples adicional","14 dias corridos após contrato aceito"])
  assert(home.includes(required), "Home lote completo sem: " + required);
for (const required of ["Atendimento 24h, todos os dias","confirmação em até 2h corridas","teto típico de até 2 horas a partir de R$ 598","Agenda aberta para janeiro de 2027","atualizado em 23/12/2026","Até 5 pessoas · operação enxuta","6 a 12 pessoas · equipe conectada","CRM e arquivos pesados","R$ 399–479/mês","R$ 479–579/mês","R$ 579–719/mês","Avulso hoje","Essencial mensal","Enviar pedido e gerar protocolo","Abrir conversa no WhatsApp com resumo","Formatação de equipamento novo ou vazio","curso de Segurança da Informação da Bradesco concluído","bootcamp de Cibersegurança DIO/Santander em andamento, ainda não concluído","Sábado, domingo, feriado ou madrugada: a porta é a mesma"])
  assert(home.includes(required), "Home lote final sem: " + required);
for (const required of ["O que a revisão mensal entrega","45–60 minutos de trabalho da PROXITI","relatório de 1 página no portal em até 2 dias úteis","Atendimento 24h, todos os dias","Agora em até 2 horas corridas","Hoje em até 4 horas corridas","Agenda aberta para janeiro de 2027"])
  assert(servicos.includes(required), "Serviços lote final sem: " + required);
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
console.log("PASS: PROXITI 24h todos os dias — níveis Agora/Hoje/Pode esperar, agenda datada, créditos, cenários por porte, Mapa→formulário direto e CTA por canal.");

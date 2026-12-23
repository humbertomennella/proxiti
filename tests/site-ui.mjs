import assert from "node:assert/strict";
import {readFileSync,existsSync,readdirSync,statSync} from "node:fs";
import {Script} from "node:vm";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const pages=["404.html","index.html","servicos/index.html","atendimento/index.html",
 "privacidade/index.html","termos/index.html","contato-seguranca/index.html",
 "duvidas/index.html","simulador/index.html"];
for(const page of pages)assert(read(page).includes("/assets/css/proxiti-ui.css"),
  page+" não carrega o framework compartilhado");
for(const path of ["assets/css/style.css","assets/css/proxiti-ui.css","assets/css/site-refine.css",
  "assets/css/redesign-2026.css",
  "assets/photos/hero-canva.svg","assets/photos/cenario-diagnostico-canva.svg",
  "assets/photos/cenario-wifi-canva.svg","assets/photos/cenario-seguranca-canva.svg",
  "assets/photos/em-casa-canva.svg",
  "assets/photos/banana-01-atendimento.svg","assets/photos/banana-02-agente-ia.svg",
  "assets/photos/banana-03-clinica.svg","assets/photos/banana-04-contabilidade.svg",
  "assets/photos/banana-05-minimercado.svg","assets/photos/banana-09-backup-casa.svg",
  "assets/photos/banana-10-pme-dashboard.svg"])
 assert(existsSync(new URL("../"+path,import.meta.url)),path+" ausente");
for(const photo of ["assets/photos/hero-canva.svg","assets/photos/cenario-diagnostico-canva.svg",
  "assets/photos/cenario-wifi-canva.svg","assets/photos/cenario-seguranca-canva.svg",
  "assets/photos/em-casa-canva.svg","assets/photos/banana-01-atendimento.svg",
  "assets/photos/banana-02-agente-ia.svg","assets/photos/banana-03-clinica.svg",
  "assets/photos/banana-04-contabilidade.svg","assets/photos/banana-05-minimercado.svg",
  "assets/photos/banana-09-backup-casa.svg","assets/photos/banana-10-pme-dashboard.svg"]){
  const svg=read(photo);
  assert(svg.includes("<image")&&svg.includes("data:image/jpeg;base64,"),
    photo+" deve embutir a foto em JPEG.");
}
const home=read("index.html");
assert(!home.includes("/assets/photos/hero-canva.svg"), "Reformulação total Parte 02: a imagem de suporte saiu do hero.");
assert(home.includes("/assets/photos/banana-10-pme-dashboard.svg")&&!home.includes("/assets/photos/banana-02-agente-ia.svg"), "Lote 2: o hero mostra o pequeno negócio organizado, sem a foto do piloto na primeira tela.");
assert(!home.includes("/assets/illustrations/diagnostico-proxiti.svg"));
assert(!home.includes('class="hero-note"'));
assert(home.includes('<table class="pricing-table"'), "Reformulação total Parte 02: preços em uma só tabela, não em cartões.");
assert.equal((home.match(/<tr[^>]*><td>/g)||[]).length,4,"A tabela de preços deve listar a oferta redesenhada: triagem gratuita, Raio-X R$ 149, acompanhamento R$ 249/mês e Casa Organizada R$ 99.");
assert(home.includes('class="hero-actions px-cluster"'));
for(const name of ["parcerias-rede.svg","parcerias-modelo.svg","parcerias-capacitacao.svg","parcerias-ingresso.svg"]){
 const art=read("assets/illustrations/"+name);
 assert(!art.includes("M0 110H1100M0 220H1100"),name+" ainda tem grade decorativa");
}

/* As páginas de recrutamento/parceria foram retiradas do site público. */
const sitemap=read("sitemap.xml");
assert(!existsSync(new URL("../seja-parceiro/index.html",import.meta.url)),
  "A página pública Seja Parceiro não deve existir.");
assert(!existsSync(new URL("../trabalhe-conosco/index.html",import.meta.url)),
  "A rota Trabalhe Conosco não deve existir.");
assert(!sitemap.includes("https://proxiti.com.br/seja-parceiro/") &&
  !sitemap.includes("https://proxiti.com.br/trabalhe-conosco/"),
  "Sitemap não pode indexar páginas removidas.");
for(const page of ["index.html","servicos/index.html","privacidade/index.html",
  "termos/index.html","contato-seguranca/index.html"]){
  const html=read(page);
  assert(!html.includes('href="/seja-parceiro/"') &&
    !html.includes('href="/trabalhe-conosco/"') &&
    !html.includes("Trabalhe Conosco") &&
    !html.includes("Seja Parceiro"),
    page+": ainda contém link ou rótulo de recrutamento/parceria.");
}
/* Privacidade §10 sobre parcerias técnicas removida em 2026-12-06 (páginas de
   parceria/carreira não existem mais): nenhuma menção a parceria pode voltar. */
{
  const priv=read("privacidade/index.html");
  assert(!/parceri/i.test(priv),
    "privacidade/index.html: ainda menciona parceria técnica.");
  assert(priv.includes("<h2>10. Atualizações</h2>"),
    "privacidade/index.html: seção 10 deve ser Atualizações após a remoção.");
}
assert(read("assets/css/style.css").includes('[data-theme="dark"]'));
assert(read("assets/js/main.js").includes("proxiti-theme-v5")); /* V5.1 (2026-12-07.5): chave nova para migrar quem salvou "light" antes da V5. */
for(const name of ["main.js","chat-widget.js","site-requests.js","support-thread.js"])
 new Script(read("assets/js/"+name),{filename:name});
for(const cssPath of ["assets/css/proxiti-ui.css","assets/css/site-refine.css"]){
 const css=read(cssPath);
 assert.equal((css.match(/{/g)||[]).length,(css.match(/}/g)||[]).length,cssPath+" possui CSS incompleto");
}
/* Escopo aprovado por Humberto em 2026-12-05: empresas e usuários domésticos. A captura exige dados da empresa só no caminho Empresa; o caminho Casa usa campos simples. O bloqueio antigo a oferta residencial não vale mais — o que continua bloqueado é o antigo catálogo B2C (/produtos/). */
/* Oferta redesenhada aprovada em 2026-12-21: formato guiado assíncrono,
   sem sessão, sem contabilidade e sem R$ 500/mês. O formulário
   Empresa/Casa, o modal e o telefone (41) 8823-5598 permanecem. */
assert(home.includes("PROXITI | Organização digital guiada em Curitiba — Raio-X R$ 149 e acompanhamento R$ 249/mês"));
assert(home.includes("Sua tecnologia organizada — com guia, sem ninguém entrar no seu computador."));
assert(home.includes("Pedir triagem gratuita"));
assert(home.includes("Falar no WhatsApp"));
assert(home.includes("Pedir triagem gratuita"),
  "Oferta redesenhada: CTA da triagem gratuita assíncrona.");
assert(home.includes('<h2 id="checkup-modal-title">Peça sua triagem gratuita assíncrona</h2>'),
  "Oferta redesenhada: título do modal da triagem.");
assert(home.includes('<button class="button button-accent" type="submit">Pedir triagem gratuita</button>'),
  "Oferta redesenhada: botão do formulário de triagem.");
const requests = read("assets/js/site-requests.js");
assert(!/avaliação inicial gratuita|20\s*minutos?/i.test(requests), "A mensagem de WhatsApp não pode prometer gratuidade ou duração não aprovada.");
assert(requests.includes('accept:"application/json"')&&requests.includes('"content-type":"application/json"')&&requests.includes('apikey:cfg.publishableKey'),
  "A Edge Function deve receber Accept, Content-Type e a chave pública via apikey.");
assert(requests.includes('String(data.get("empresa")||"Não informada")')&&
  requests.includes('String(data.get("equipamento")||"Não informado")')&&
  requests.includes('String(data.get("area")||"")'),
  "O payload B2B deve incluir empresa, computadores e necessidade principal.");
assert(home.includes('href="/atendimento/?chat=1" data-open-chat'), "O botão de chat precisa ter um destino funcional sem JavaScript.");
assert(home.includes('id="precos"')&&home.includes("Plano Essencial")===false);
for(const required of ['name="empresa"','<option>1</option>','2-3','4-5','6 ou mais','Backup e segurança','Computador lento ou travando','Acessos e senhas desorganizados','Quero organizar tudo'])
 assert(home.includes(required),"Página inicial: conteúdo B2B ausente: "+required);
assert(!/Residências|Residencial|uso pessoal|atendimento em domicílio/i.test(home),"Página inicial ainda apresenta oferta B2C/residencial.");
assert(!home.includes("/produtos/"),"Página inicial ainda aponta para produtos B2C.");
assert(!sitemap.includes("/produtos/"),"Sitemap ainda indexa páginas B2C.");
/* Casa Organizada (oferta redesenhada 2026-12-21): pacote único de R$ 99. */
assert(!home.includes("exclusivamente B2B"),"Página inicial ainda afirma atendimento exclusivamente B2B.");
for(const required of ["PROXITI em casa","Wi-Fi e atualizações","Fotos e backup","Senhas, 2FA e golpes",
  "Casa Organizada por R$ 99",
  'name="publico"','value="casa"'])
 assert(home.includes(required),"Página inicial: oferta doméstica ausente: "+required);
assert(read("servicos/index.html").includes("PROXITI em casa"),"Serviços: entrada doméstica ausente.");
/* Dúvidas frequentes — home em 6 seções (2026-12-06.9): o FAQ saiu da home e
   virou a página /duvidas/; as perguntas domésticas e as do piloto de IA são
   verificadas lá, não na home. */
const duvidas=read("duvidas/index.html");
for(const required of ["Vocês atendem pessoa física, em casa?","Quanto custa o Casa Organizada?",
  "Preciso assinar contrato?","Vocês emitem nota fiscal? Qual é o CNPJ?","Quem responde pela PROXITI?","IA é coisa de empresa grande?","E se a IA responder errado?",
  "E se parar tudo, com urgência?","Meus dados vão para onde?"])
 assert(duvidas.includes(required),"Dúvidas: pergunta ausente: "+required);
/* Lote 2 (2026-12-22): FAQ começa pelo que ajuda a decidir (formato,
   preço, prazo, pagamento) e o piloto, em construção, fica por último. */
assert(duvidas.indexOf('id="faq-formato"')!==-1&&duvidas.indexOf('id="faq-ia"')!==-1&&
  duvidas.indexOf('id="faq-formato"')<duvidas.indexOf('id="faq-ia"')&&
  duvidas.indexOf("Quanto custa? Deve ser caro.")<duvidas.indexOf("IA é coisa de empresa grande?")&&
  duvidas.indexOf("Como eu pago depois de aceitar a proposta?")<duvidas.indexOf("IA é coisa de empresa grande?"),
  "Dúvidas: formato/preço/pagamento antes do piloto.");
assert(duvidas.includes('data-release="2026-12-07.6"'),
  "Dúvidas deve declarar data-release 2026-12-07.6.");
/* Formulário Empresa/Casa aprovado por Humberto em 2026-12-06 (opção A): rótulos
   de casa, campo de computadores visível para Casa, opção de Wi-Fi. */
assert(home.includes("Wi-Fi fraco ou caindo"),"Página inicial: opção de Wi-Fi ausente no campo de necessidade principal.");
for(const label of ['data-label-casa="Seu nome"','data-label-casa="Telefone"','data-label-casa="Quantos computadores em casa"','data-label-casa="O que você quer organizar"','data-label-casa="Contexto"'])
  assert(home.includes(label),"Página inicial: rótulo de casa ausente: "+label);
assert(!home.includes('<div class="field" data-publico="empresa"><label for="equipamento"'),"Página inicial: campo de computadores não pode ficar oculto para Casa.");
/* Correção 2026-12-06 (teste interativo): campos [data-publico="empresa"]
   (Cargo e Nome da empresa) continuavam visíveis para Casa porque
   .field{display:grid} sobrepõe o [hidden] do navegador. A correção usa
   regra CSS com !important + classe field-hidden no JS. */
const styleCss=read("assets/css/style.css");
assert(styleCss.includes("[hidden]{display:none!important}"),
  "style.css deve forçar [hidden] com display:none!important.");
assert(styleCss.includes(".field.field-hidden{display:none!important}"),
  "style.css deve esconder .field.field-hidden.");
assert(requests.includes('el.classList.toggle("field-hidden",casa)'),
  "site-requests.js deve alternar a classe field-hidden conforme Empresa/Casa.");
assert(home.includes('site-requests.js?v=20261222-2'),
  "Home deve carregar site-requests.js com cache-busting (evita JS antigo em cache).");
assert(home.includes('data-release="2026-12-07.6"'),
  "Home deve declarar data-release 2026-12-07.6 (rolagem nativa).");
/* Correção 2026-12-08 (rolagem travada): `scroll-behavior: smooth` no
   `html` animava a rolagem de roda e de toque e perdia entrada — medido
   em navegador real (giro de 800px assentava em ~500ms; 12 giros de roda
   perdiam 1200px; fling de toque no celular caía de ~455px para ~235px).
   A rolagem volta a ser nativa; só o clique em âncora interna desliza
   suave, via scrollIntoView em main.js. */
const futuroCssRolagem = read("assets/css/futuro.css");
const mainJs = read("assets/js/main.js");
assert(!/html\s*\{[^}]*scroll-behavior:\s*smooth/.test(styleCss),
  "style.css não pode declarar scroll-behavior: smooth no html.");
assert(!/html\s*\{[^}]*scroll-behavior:\s*smooth/.test(futuroCssRolagem),
  "futuro.css não pode declarar scroll-behavior: smooth no html.");
assert(mainJs.includes('target.scrollIntoView({ behavior:'),
  "main.js deve deslizar suave só no clique em âncora interna.");
assert(!home.includes("Suporte de TI para micro e pequenas empresas"),
  "Reformulação total Parte 02: a linha de suporte do hero saiu.");
assert(!home.includes('class="para-quem'),
  "Reformulação total Parte 02: o bloco Para quem saiu da home.");
assert(requests.includes("dataset.labelCasa")&&requests.includes("data-label-empresa"),
  "site-requests.js deve trocar os rótulos conforme Empresa/Casa.");
assert(requests.includes("Computadores em casa:"),"O chamado doméstico deve incluir a quantidade de computadores em casa.");
assert(requests.includes("Usuário doméstico")&&requests.includes("Triagem gratuita (casa):"),
  "O formulário deve rotular o chamado doméstico como casa.");
new Script(requests,{filename:"site-requests.js"});
assert(requests.includes('String(data.get("empresa")||"Não informada")'));
assert(!requests.includes('data.get("cargo")')&&!requests.includes('data.get("impacto")'),
  "Lote 2: formulário enxuto não pede cargo nem impacto.");
assert(requests.includes("Computadores:")&&!requests.includes("Estações"));
/* Varredura editorial de todas as páginas HTML publicáveis. */
function htmlFiles(dir="."){
  return readdirSync(new URL("../"+dir+"/",import.meta.url))
    .flatMap(name=>{
      const path=(dir==="."?"":dir+"/")+name;
      const full=new URL("../"+path,import.meta.url);
      if(statSync(full).isDirectory())return name.startsWith(".")||name==="node_modules"?[]:htmlFiles(path);
      return path.endsWith(".html")?[path]:[];
    });
}
for(const page of htmlFiles()){
  const html=read(page);
  /* Oferta redesenhada (2026-12-21): nenhuma página pública pode voltar a
     prometer a oferta antiga. Negação declarada ("não é monitoramento
     contínuo", "não há sessão remota") não casa com estes padrões. */
  assert(!/suporte\s+ilimitado|avaliação\s+inicial\s+gratuita|20\s*min|R\$\s*500|TI gerenciada|diagnóstico gratuito|orçamento sob medida|atendimento (remoto|presencial)|suporte (remoto|presencial)/i.test(html),
    page+": promessa da oferta antiga (sessão, R$ 500/mês ou diagnóstico de 20 min).");
  assert(!/<h3>Contabilidade<\/h3>/.test(html),
    page+": contabilidade não é segmento da oferta redesenhada.");
}
console.log("PROXITI: temas, scripts, formulário Empresa/Casa, planos, SEO, oferta doméstica e remoção de rotas B2C validados.");


/* Triagem: CTA abre modal real e o formulário promete só o mini-mapa em dias úteis. */
assert(home.includes('data-open-checkup'));
assert(home.includes('<dialog class="checkup-modal" id="checkup-modal"'));
assert(home.includes('id="checkup-modal-content"'));
assert(home.includes('mini-mapa de 1 página chega em até 2 dias úteis'));
assert(home.includes('não é uma varredura automatizada, pentest ou laudo de segurança'));
const checkupScript=read("assets/js/checkup-modal.js");
new Script(checkupScript,{filename:"checkup-modal.js"});
assert(!requests.includes('if(!stash){tell('), "A falta de armazenamento local não pode bloquear o registro remoto.");
assert(requests.includes("if(stash){") && requests.includes("O registro remoto não deve falhar por restrições de armazenamento local."), "Falha ao salvar localmente não deve cancelar uma solicitação registrada.");
assert(checkupScript.includes("showModal()")&&checkupScript.includes("close()"));
const services=read("servicos/index.html");
/* Versão honesta 2026-12-07.5: TI primeiro — os 3 serviços de TI no topo
   e a base com o preço; o piloto de IA virou bloco marcado como em construção. */
assert(services.includes("Você executa com guia"));
assert(services.includes('<h2 id="como-comeca-title">Da triagem ao relatório assinado.</h2>'));
assert(services.includes("Fora do escopo, declarado"));

/* Limpeza das rotas B2C em páginas institucionais. */
for(const page of ["404.html","privacidade/index.html","termos/index.html","contato-seguranca/index.html"]){
 const html=read(page);
 assert(!html.includes('href="/produtos/"'),page+": link para catálogo B2C removido do site público.");
}
assert(!read("README.md").includes("`/produtos/` — catálogo de produtos digitais."));
const card=read("cartao/index.html");
assert(card.includes("Organização digital guiada para pequenas empresas"));
assert(card.includes("Para micro e pequenas empresas e para casa, em Curitiba."));
assert(!/residências|em casa ou no seu negócio|atendimento para residências/i.test(card), "Cartão público ainda comunica oferta B2C.");

/* Os scripts e visuais do antigo produto B2C não devem voltar a ser referenciados. */
assert(!read("assets/js/main.js").includes("data-checkout"));
assert(!read("assets/css/style.css").includes("pc-mini-gallery"));
assert(!home.includes("/assets/products/"));

/* Consistência dos serviços de TI: títulos e descrições não podem divergir.
   Versão honesta 2026-12-07.5: três painéis de TI entregues hoje; IA e
   automação saíram dos painéis e viraram bloco de piloto em construção. */
const servicePanels=home.split('<article class="service-panel reveal">').slice(1).map(part=>part.split("</article>")[0]);
assert.equal(servicePanels.length,3,"A home deve apresentar três serviços de TI.");
assert(servicePanels[0].includes("Raio-X Digital Guiado — R$ 149"));
assert(servicePanels[1].includes("Acompanhamento Mensal — R$ 249/mês"));
assert(servicePanels[2].includes("Casa Organizada — R$ 99"));
for(const panel of servicePanels)
  assert(/R\$ (149|249|99)/.test(panel),
    "Oferta redesenhada: painel sem o preço publicado do pacote.");
assert(home.includes('<div class="service-base reveal">')&&home.includes("Fora do escopo, declarado:"),
  "Oferta redesenhada: fora do escopo declarado, sem 4º serviço.");
assert(home.includes("Ninguém entra no seu computador"));
assert(!home.includes("R$ 500"),"Oferta redesenhada: R$ 500/mês saiu da home.");
assert(services.includes("backup conferido")||services.includes("Conferência mensal guiada de backup"),
  "Serviços: conferência de backup por evidência deve estar declarada.");
assert(!read("404.html").includes("catálogo de produtos"));

/* SEO institucional e remoção de textos B2C históricos. */
for(const [page,url] of [
 ["privacidade/index.html","https://proxiti.com.br/privacidade/"],
 ["termos/index.html","https://proxiti.com.br/termos/"],
 ["contato-seguranca/index.html","https://proxiti.com.br/contato-seguranca/"],
 ["servicos/index.html","https://proxiti.com.br/servicos/"]
]){
 const html=read(page);
 assert(html.includes('rel="canonical" href="'+url+'"'),page+": canonical ausente");
 assert(html.includes('property="og:title"')&&html.includes('property="og:description"')&&html.includes('property="og:image"'),page+": metadados sociais incompletos");
 assert(html.includes('name="twitter:card"'),page+": Twitter card ausente");
}
assert(!read("termos/index.html").includes("Produtos digitais"));
assert(!read("404.html").includes("catálogo de produtos"));
assert(sitemap.includes("<loc>https://proxiti.com.br/</loc><lastmod>2026-12-22</lastmod>"),"Sitemap: data da home deve refletir a última revisão de conteúdo.");
assert(sitemap.includes("<loc>https://proxiti.com.br/atendimento/</loc>"),"Sitemap: página de atendimento deve estar listada.");
assert(!sitemap.includes("https://proxiti.com.br/minha-proxiti/")&&!sitemap.includes("https://proxiti.com.br/cartao/"),"Sitemap: portal logado e cartão digital ficam fora do sitemap.");
assert(sitemap.includes("<loc>https://proxiti.com.br/servicos/</loc><lastmod>2026-12-22</lastmod>"),"Sitemap: data da página de serviços deve refletir a última revisão.");
assert(!services.includes("R$ 500"),"Oferta redesenhada: R$ 500/mês saiu de Serviços.");
assert(services.includes("R$ 249/mês"),"Serviços: acompanhamento mensal deve declarar R$ 249/mês.");


/* Regression checks for the November 2026 premium visual redesign. */
const visualCss=read("assets/css/visual-consistency.css");
assert(home.includes('href="/assets/css/visual-consistency.css"'),
  "Homepage must load the premium visual stylesheet.");
assert(home.includes('href="/assets/css/redesign-2026.css"'),
  "Redesign 2026-12-06: home deve carregar a camada visual redesign-2026.css.");
assert(services.includes('href="/assets/css/redesign-2026.css"'),
  "Redesign 2026-12-06: serviços deve carregar a camada visual redesign-2026.css.");
assert(home.includes('class="hero-badge"'),
  "Redesign 2026-12-06: hero deve ter o selo com a voz PROXITI.");
assert(home.includes('class="hero-voice"'),
  "Redesign 2026-12-06: hero deve ter a linha de voz PROXITI.");
/* Imagens Banana 2026-12-06 (Gemini + Banana, geradas por Humberto): home usa as
   fotos do agente de IA, dos 3 segmentos, do backup em casa e do painel PME. */
assert(home.includes("/assets/photos/banana-01-atendimento.svg") &&
  home.includes("/assets/photos/banana-09-backup-casa.svg") &&
  home.includes("/assets/photos/banana-10-pme-dashboard.svg") &&
  !home.includes("/assets/photos/banana-02-agente-ia.svg"),
  "Lote 2: home usa atendimento, backup e PME; a foto do piloto saiu da primeira tela.");
assert(read("atendimento/index.html").includes("/assets/photos/banana-01-atendimento.svg"),
  "Imagens Banana 2026-12-06: atendimento deve usar a foto de atendimento.");
assert(services.includes("/assets/photos/banana-10-pme-dashboard.svg"),
  "Oferta redesenhada: servicos usa a foto do painel da pequena empresa.");
assert(!home.includes("/assets/photos/cenario-diagnostico-canva.svg") &&
  !home.includes("/assets/photos/cenario-wifi-canva.svg") &&
  !home.includes("/assets/photos/cenario-seguranca-canva.svg") &&
  home.includes("/assets/photos/em-casa-canva.svg"),
  "Home em 6 seções: carrossel removido; seção Em casa mantém a foto do Canva.");
assert(home.includes('fonts.googleapis.com/css2?family=Inter')&&home.includes('family=Manrope'),
  "Homepage must load the new Inter + Manrope typography.");
assert.equal((visualCss.match(/{/g)||[]).length,(visualCss.match(/}/g)||[]).length,
  "Premium visual stylesheet has unbalanced CSS blocks.");
const redesignCss=read("assets/css/redesign-2026.css");
assert.equal((redesignCss.match(/{/g)||[]).length,(redesignCss.match(/}/g)||[]).length,
  "Redesign stylesheet has unbalanced CSS blocks.");
for(const required of [
  "@media (max-width:390px)",
  "min-height:48px",
  "overflow-x:clip",
  "aspect-ratio:4/3",
  "prefers-reduced-motion:reduce",
  ".hero-badge",
  ".hero-voice",
]) assert(redesignCss.includes(required),
  "Redesign stylesheet is missing a required mobile-first rule: "+required);
for(const required of [
  '--px-font-display:"Manrope"', 
  '.site-header{height:82px',
  '.hero{padding-top:calc(var(--header-h) + clamp(76px',
  '.scenario-card{grid-template-columns:minmax(0,1fr) minmax(0,.92fr)',
  '.entry-card:hover{transform:translateY(-6px)',
  '@media(max-width:1120px)',
  '@media(max-width:860px)',
  '@media(max-width:660px)',
  'prefers-reduced-motion:reduce'
]) assert(visualCss.includes(required),
  "Premium visual stylesheet is missing a required design/responsive rule: "+required);
for(const [path,alt] of [
  ["assets/illustrations/scenario-performance.svg","Diagnóstico de computadores"],
  ["assets/illustrations/scenario-network.svg","Infraestrutura de rede empresarial"],
  ["assets/illustrations/scenario-security.svg","Proteção de dados, backup e acessos"]
]){
  const art=read(path);
  assert(art.includes('<svg')&&art.includes('<title')&&art.includes(alt),
    path+" must be a detailed, accessible SVG illustration.");
  assert(art.includes('viewBox="0 0 920 620"'),
    path+" must use the updated carousel artwork dimensions.");
}

/* Telefone PROXITI — correção 2026-12-06 (Humberto): o número é (41) 8823-5598.
   Os links tel:/wa.me/ e o vCard usam +554188235598, que é exatamente esse número
   (55 + 41 + 88235598). Nunca exibir "88235-5598" — foi o erro da PR #68. */
for(const page of ["index.html","servicos/index.html","atendimento/index.html",
  "privacidade/index.html","termos/index.html","contato-seguranca/index.html",
  "cartao/index.html","duvidas/index.html","simulador/index.html"]){
  const html=read(page);
  assert(!html.includes("88235-5598"),
    page+": texto exibido com o número errado 88235-5598 (o correto é 8823-5598).");
  assert(html.includes("(41) 8823-5598") || html.includes("+55 41 8823-5598"),
    page+": deve exibir o telefone (41) 8823-5598.");
}
assert(home.includes('"telephone":"+55 41 8823-5598"'),
  "JSON-LD da home deve declarar o telefone +55 41 8823-5598.");

/* Oferta redesenhada (2026-12-21): preços fechados dos pacotes guiados.
   Nada de pacote de IA, R$ 500/mês ou diagnóstico de 20 min. */
for(const required of [
  "Triagem gratuita assíncrona","Raio-X Digital Guiado",
  "Acompanhamento Mensal","Casa Organizada",
  "R$ 249/mês","R$ 149, pagamento único (50/50)","R$ 99, pagamento único"])
 assert(home.includes(required),"Versão honesta 2026-12-07.5: preço publicado ausente na home: "+required);
for(const proibido of [
  "R$ 1.500–2.500","R$ 300–500/mês","R$ 2.500–4.000","R$ 590–990/mês",
  "R$ 4.000–8.000","R$ 990–1.500/mês","R$ 1.500–3.000","R$ 150–200/h",
  "Agente de IA no WhatsApp","Automação simples","Automação de processo médio","Workshop"])
 assert(!home.includes(proibido),"Versão honesta 2026-12-07.5: preço/serviço de IA não entregue na home: "+proibido);
for(const proibido of [
  "Clínica odontológica","Escritório de contabilidade","Minimercado</h3>",
  "R$ 2.900","R$ 690/mês","R$ 4.500","R$ 1.900","R$ 390/mês",
  "No 1º mês, o dono percebe"])
 assert(!home.includes(proibido),"Versão honesta 2026-12-07.5: pacote de IA não entregue na home: "+proibido);
assert(!home.includes('id="exemplos"'),
  "Versão honesta 2026-12-07.5: a seção de exemplos de pacotes de IA saiu da home.");
/* Simulador — home em 6 seções (2026-12-06.9): saiu da home e virou a
   página /simulador/; o exemplo da clínica continua marcado como estimativa. */
const simulador=read("simulador/index.html");
assert(simulador.includes('id="simulador"')&&simulador.includes("sem promessa de resultado"),
  "Simulador: deve declarar que não promete resultado.");
assert(!simulador.includes("Clínica Sorriso")&&!simulador.includes("Payback")&&!simulador.includes("payback"),
  "Simulador: exemplo inventado e payback de automação não entregue saíram.");
assert(!/garantimos (economia|resultado|retorno)/i.test(home),
  "Reformulação 2026-12-06: a home não pode prometer economia ou resultado garantido.");
assert(home.includes("/simulador/")&&home.includes("/duvidas/"),
  "Home em 6 seções: deve apontar para o simulador e as dúvidas.");
assert(home.includes("wa.me/554188235598"),
  "Reformulação 2026-12-06: link de WhatsApp wa.me/554188235598 ausente.");
/* Home em 6 seções (2026-12-07.5, versão honesta): hero, serviços,
   segmentos, preços, em casa e contato. A seção de exemplos saiu: só
   vendia pacotes de IA/automação nunca entregues. Dor, cenários,
   diferenciais, públicos, simulador, pré-diagnóstico, sobre e FAQ não
   são seções da home. */
assert.equal((home.match(/<section class="(hero|section)[ "]/g)||[]).length,6,
  "A home deve ter 6 seções: hero, serviços, segmentos, preços, em casa e contato.");
assert(!home.includes('id="dor"')&&!home.includes('id="cenarios"')&&!home.includes('id="simulador"')&&
  !home.includes('id="faq"')&&!home.includes('id="sobre"')&&!home.includes('id="pre-diagnostico"'),
  "A home não pode manter as seções removidas na reestruturação de 6 seções.");
assert(home.includes('id="ia"'),
  "Versão honesta 2026-12-07.5: seção de serviços ausente.");
/* Versão honesta (2026-12-07.5): posicionamento novo no hero, 3 passos
   como linha curta (sem teste e sem prazo prometido) e contato reescrito.
   Exemplos com "o que o dono percebe no 1º mês" foram removidos: nada
   daquilo foi observado nem entregue. */
assert(home.includes("Organização digital guiada em Curitiba — para pequenas empresas e para casa"),
  "Versão honesta 2026-12-07.5: kicker do hero com o posicionamento novo.");
assert(home.includes("Você executa com guia, a gente analisa, confere e assina o relatório. Ninguém entra no seu computador."),
  "Versão honesta 2026-12-07.5: texto do hero com o posicionamento novo.");
assert(home.includes("Triagem gratuita assíncrona (mini-mapa em até 2 dias úteis) → Você executa com guia → A gente confere e assina o relatório."),
  "Versão honesta 2026-12-07.5: linha de passos sem teste e sem prazo prometido.");
assert(home.includes('id="como-funciona"'),
  "Reformulação total Parte 02: a linha de passos mantém o id como-funciona (links de navegação das demais páginas).");
assert(!home.includes("No 1º mês, o dono percebe"),
  "Versão honesta 2026-12-07.5: resultado de 1º mês não observado saiu da home.");
assert(home.includes('<h2 id="contato-title">Fale com a PROXITI.</h2>'),
  "Reformulação total Parte 02: título da seção de contato.");
assert(home.includes("Comece pela triagem gratuita assíncrona: mini-mapa de 1 página em até 2 dias úteis."),
  "Versão honesta 2026-12-07.5: texto da seção de contato.");
assert(!/suporte 24\/7|SLA de minutos|plantão 24 horas/i.test(home),
  "Reformulação 2026-12-06: a home não pode prometer plantão 24h ou SLA fora do horário comercial.");
/* Serviços: mesmos preços de TI da home, coerente com ela. */
assert(services.includes("Raio-X Digital Guiado")&&services.includes("Acompanhamento Mensal")&&
  services.includes("Casa Organizada"),
  "Serviços: seção de TI ausente.");
assert(!services.includes("R$ 2.500–4.000")&&!services.includes("R$ 590–990/mês")&&
  !services.includes("R$ 1.500–2.500")&&!services.includes("R$ 300–500/mês")&&
  !services.includes("R$ 4.000–8.000")&&!services.includes("R$ 990–1.500/mês")&&
  !services.includes("R$ 2.900")&&!services.includes("R$ 4.500")&&!services.includes("R$ 1.900"),
  "Serviços: preços de IA/automação não entregues.");

/* Versão honesta 2026-12-07.5 (páginas restantes): atendimento, privacidade,
   termos, contato-seguranca, cartão e 404 no posicionamento de TI + piloto
   em construção. Nada pode prometer plantão 24h, SLA fora do horário
   comercial ou resultado garantido; o telefone (41) 8823-5598 nunca muda. */
const atendimento=read("atendimento/index.html");
for(const required of [
  "Como falar com a PROXITI?",
  "Ver a demonstração do piloto",
  "Abrir chamado",
  "Minha PROXITI",
  "O QUE A DEMONSTRAÇÃO MOSTRA",
  "PRAZOS DE RESPOSTA",
  "próximo dia útil",
  "Assíncrono, em dias úteis",
  "Não há plantão 24h",
  "wa.me/554188235598"])
 assert(atendimento.includes(required),"Versão honesta 2026-12-07.5: atendimento sem o posicionamento demonstração+equipe: "+required);
assert(atendimento.includes('id="support-start"')&&atendimento.includes('id="support-conversation"')&&atendimento.includes('id="customer-reply"'),
  "Reformulação 2026-12-06: atendimento não pode quebrar o formulário e o chat.");
assert(atendimento.includes("/assets/js/support-thread.js"),
  "Reformulação 2026-12-06: atendimento deve carregar o script do chat.");
const priv2=read("privacidade/index.html");
for(const required of [
  "<h2>11. WhatsApp</h2>",
  "<h2>12. IA e automação</h2>",
  "não vende dados",
  "Preparar o piloto de IA e automação, somente com autorização do cliente.",
  "Você pode pedir atendimento humano a qualquer momento."])
 assert(priv2.includes(required),"Reformulação 2026-12-06: privacidade sem a cobertura de IA/WhatsApp: "+required);
const termos=read("termos/index.html");
for(const required of [
  "<h2>10. Atendimento automático e demonstração</h2>",
  "<h2>11. Piloto de IA e automação (em construção)</h2>",
  "<h2>12. Prazos de resposta</h2>",
  "não promete resultado",
  "Não há plantão 24h",
  "sem teste de 7 dias em execução"])
 assert(termos.includes(required),"Versão honesta 2026-12-07.5: termos sem as seções do piloto: "+required);
assert(termos.includes("A proposta vale por 7 dias"),
  "Versão honesta 2026-12-07.5: termos devem declarar proposta válida por 7 dias.");
const contatoSeg=read("contato-seguranca/index.html");
for(const required of [
  "<h2>Golpes usando o nome da PROXITI</h2>",
  "nunca pede senha",
  "Mensagens automáticas, agentes ou perfis que se apresentem como PROXITI sem serem da PROXITI."])
 assert(contatoSeg.includes(required),"Reformulação 2026-12-06: contato-seguranca sem a cobertura de golpes/IA: "+required);
for(const required of [
  "Sua tecnologia organizada.",
  "Organização digital guiada para pequenas empresas",
  "Ninguém entra no seu computador"])
 assert(card.includes(required),"Versão honesta 2026-12-07.5: cartão sem o novo posicionamento: "+required);
assert(read("404.html").includes("demonstração do piloto"),
  "Versão honesta 2026-12-07.5: 404 sem o novo posicionamento.");
assert(sitemap.includes("<loc>https://proxiti.com.br/duvidas/</loc><lastmod>2026-12-22</lastmod>")&&
  sitemap.includes("<loc>https://proxiti.com.br/simulador/</loc><lastmod>2026-12-22</lastmod>")&&
  sitemap.includes("<loc>https://proxiti.com.br/privacidade/</loc><lastmod>2026-12-22</lastmod>")&&
  sitemap.includes("<loc>https://proxiti.com.br/termos/</loc><lastmod>2026-12-22</lastmod>")&&
  sitemap.includes("<loc>https://proxiti.com.br/contato-seguranca/</loc><lastmod>2026-12-21</lastmod>"),
  "Sitemap: lastmod das páginas alteradas na etapa 8 deve ser 2026-12-22.");
assert(services.includes('data-release="2026-12-07.6"'),
  "Serviços deve declarar data-release 2026-12-07.6.");
/* Varredura final: número errado e promessas proibidas não podem existir em nenhuma página pública. */
for(const page of ["index.html","servicos/index.html","atendimento/index.html",
  "privacidade/index.html","termos/index.html","contato-seguranca/index.html",
  "cartao/index.html","404.html","duvidas/index.html","simulador/index.html"]){
  const html=read(page);
  assert(!html.includes("88235-5598"),page+": número errado 88235-5598.");
  assert(!/suporte 24\/7|SLA de minutos/i.test(html),
    page+": promessa de plantão/SLA proibida.");
  assert(!/garantimos (economia|resultado|retorno)|dobrar suas vendas|zero faltas/i.test(html),
    page+": promessa de resultado proibida.");
}
console.log("PROXITI: home em 6 seções, dúvidas e simulador (2026-12-07.5, versão honesta).");
/* Demo interativo do agente: lote 2 tirou a demo do hero — ela monta
   depois dos pacotes na home e em /atendimento/, sem competir com a oferta. */
assert(home.includes('/assets/css/efeitos-ia.css')&&home.includes('data-agente-demo')&&
  home.includes('/assets/js/agente-demo.js')&&home.includes('/assets/js/efeitos-ia.js')&&
  home.indexOf('id="agente-demo"')>home.indexOf('id="ia"')&&
  home.indexOf('id="agente-demo"')>home.indexOf('id="segmentos"')===false,
  "Demo: home deve montar o agente depois dos pacotes, fora do hero.");
assert(atendimento.includes('/assets/css/efeitos-ia.css')&&atendimento.includes('data-agente-demo')&&
  atendimento.includes('/assets/js/agente-demo.js'),
  "Demo: /atendimento/ deve montar o agente acima do chat.");
console.log("PROXITI: reestruturação total 2026-12-07.3 — site inteiro + demo do agente.");
/* Correção V5.1 (2026-12-07.5, feedback de Humberto com 8 prints): rolagem,
   tema escuro sem grade, assistente compacto no celular, demo compacta no
   PC, grids sem buraco, segmentos, em casa com passos, preços com destaque,
   seletor Empresa/Casa em cards e rodapé com hierarquia. */
assert(home.includes('id="segmentos"') && home.includes('Para quem a desorganização custa caro.'),
  "V5.1: home deve ter a seção de segmentos.");
for (const seg of ["Clínicas e odontologia","Advocacia","Imobiliárias e corretores",
  "Minimercados","Salões e estética","Restaurantes","Escolas e creches","Oficinas","E-commerce de bairro"])
  assert(home.includes(seg), "V5.1: segmento ausente na home: " + seg);
assert(home.includes('class="em-casa-passos') && home.includes("Casa Organizada — R$ 99") &&
  home.includes("Triagem gratuita assíncrona"),
  "Oferta redesenhada: em casa deve ter os 3 passos (triagem, pacote, sprint).");
assert(home.includes('class="pricing-destaque"') && home.includes('class="pricing-selo"'),
  "V5.1: a linha do agente (mais procurado) deve estar em destaque na tabela de preços.");
assert(home.includes('class="field field-full publico-field"') &&
  home.includes('class="publico-opcao"') &&
  home.includes('name="publico"') && home.includes('value="casa"'),
  "V5.1: seletor Empresa/Casa deve ser em cards, sem mudar os campos.");
assert(home.includes('class="hero-visual-media"'),
  "V5.1: imagem e selo do hero devem estar no container próprio (selo fora do demo).");
assert(home.includes('footer-titulo'),
  "V5.1: rodapé deve ter título na coluna de navegação.");
const futuroCss = read("assets/css/futuro.css");
assert(futuroCss.includes("V5.1") && futuroCss.includes("body::before") &&
  futuroCss.includes("display: none"),
  "V5.1: a grade fixa do tema escuro deve estar removida.");
assert(futuroCss.includes("scroll-padding-top") && futuroCss.includes("scroll-behavior: smooth"),
  "V5.1: rolagem suave com recuo do header deve existir.");
assert(futuroCss.includes(".publico-opcao:has(input:checked)") &&
  futuroCss.includes(".segmentos-grid") && futuroCss.includes(".em-casa-passos"),
  "V5.1: CSS de seletor, segmentos e passos em casa ausente.");
assert(futuroCss.includes("#ia .service-flow-row") &&
  futuroCss.includes(".request-consent label"),
  "V5.1: linhas de serviço empilhadas na home e texto de consentimento em bloco ausentes.");
const futuroJs = read("assets/js/futuro.js");
assert(futuroJs.includes("segmentos: {") && futuroJs.includes("advocacia") &&
  futuroJs.includes("publico-opcao--ativo"),
  "V5.1: assistente deve conhecer os segmentos e o seletor deve ter fallback sem :has().");
assert.equal((futuroCss.match(/{/g)||[]).length,(futuroCss.match(/}/g)||[]).length,
  "futuro.css V5.1 possui CSS incompleto.");
console.log("PROXITI: correção visual V5.1 2026-12-07.5 — 11 pontos do feedback.");

/* Etapa 3 — privacidade: aceite registrado (data/hora/versão) e confirmação
   de e-mail ditos na política, sem juridiquês; versão atual datada. */
const priv3=read("privacidade/index.html");
for(const required of [
  "o registro permanente desse aceite no servidor está sendo ligado",
  "não afirmamos um registro que ainda não existe",
  "podemos enviar um link de confirmação",
  "o acesso só é liberado depois do clique no link",
  "Versão atual: 22 de dezembro de 2026",
  "(41) 8823-5598"])
 assert(priv3.includes(required),"Etapa 3: privacidade sem registro do aceite/confirmação: "+required);
console.log("PROXITI: etapa 3 — aceite enviado com versão 2026-12-22; registro no servidor ainda sendo ligado, dito na política.");

/* Etapa 4 — notificações: ainda NÃO há aviso automático por e-mail, e o
   site precisa dizer isso em vez de prometer. Quando o provedor ligar e o
   teste ponta a ponta passar, estes textos (e este bloco) mudam juntos —
   lista exata no pacote etapa4-notificacoes.md, Parte F. */
const requests4=read("assets/js/site-requests.js");
assert(requests4.includes("ainda não enviamos confirmação nem aviso por e-mail"),
  "Etapa 4: confirmação do formulário não pode prometer e-mail que não existe.");
assert(atendimento.includes("Ainda não enviamos aviso por e-mail quando ele responder"),
  "Etapa 4: chat sem login precisa avisar que não há aviso por e-mail.");
const portal4=read("minha-proxiti/index.html");
assert(portal4.includes("Avisos automáticos por e-mail ainda não estão ligados")&&
 portal4.includes("É por onde Humberto · PROXITI tenta falar com você primeiro"),
  "Etapa 4: portal precisa dizer que aviso automático ainda não está ligado e o que o canal preferido significa.");
const priv4=read("privacidade/index.html");
assert(priv4.includes("ainda não envia avisos automáticos por e-mail sobre chamados")&&
 priv4.includes("Os únicos e-mails automáticos são os da conta"),
  "Etapa 4: privacidade precisa declarar que hoje não há aviso automático de chamado.");
for(const [name,content] of [["formulário",requests4],["atendimento",atendimento],
  ["portal",portal4],["privacidade",priv4]])
 assert(!/você (receberá|vai receber) (um )?(e-mail|aviso)|avisaremos por e-mail|notificaremos/i.test(content),
  "Etapa 4: "+name+" promete notificação que ainda não existe.");
console.log("PROXITI: etapa 4 — sem promessa de aviso; textos honestos até o provedor ligar.");

/* Etapa 5 — entrar sem senha: o portal oferece o link por e-mail sem
   prometer entrega (provedor da etapa 4 ainda não ligado) e mantém a
   senha como alternativa visível. */
const portal5=read("minha-proxiti/index.html");
assert(portal5.includes(">Sem senha</button>")&&portal5.includes(">Com senha</button>")&&
 portal5.includes("Enviar link para entrar")&&
 portal5.includes("pode demorar alguns minutos")&&
 portal5.includes("spam ou lixo eletrônico")&&
 portal5.includes("(41) 8823-5598"),
 "Etapa 5: portal precisa da opção sem senha com texto honesto sobre o e-mail.");
assert(!/entrega garantida|garantimos a entrega|chega na hora|receberá o link em/i.test(portal5),
 "Etapa 5: portal não pode prometer entrega do link enquanto o provedor não liga.");
console.log("PROXITI: etapa 5 — entrar sem senha, sem promessa de entrega.");

/* Oferta redesenhada aprovada em 2026-12-21 — presença da nova oferta e
   ausência da antiga em páginas públicas, assistente e portal. */
{
  const FORMATO="Você executa com guia, a gente analisa, confere e assina o relatório. Ninguém entra no seu computador.";
  for(const page of ["index.html","servicos/index.html","duvidas/index.html","atendimento/index.html","cartao/index.html"])
    assert(read(page).includes(FORMATO),page+": formato declarado na primeira frase ausente.");
  for(const page of ["index.html","servicos/index.html","simulador/index.html","duvidas/index.html","atendimento/index.html","cartao/index.html","404.html","privacidade/index.html","termos/index.html","contato-seguranca/index.html"]){
    const html=read(page);
    assert(!/R\$\s*500|20\s*min|TI gerenciada|diagnóstico gratuito|orçamento sob medida/i.test(html),
      page+": oferta antiga ainda presente.");
    assert(!/<h3>Contabilidade<\/h3>/.test(html),page+": segmento contabilidade ainda presente.");
  }
  for(const required of ["mini-mapa de 1 página em até 2 dias úteis","até 3 triagens gratuitas por semana",
    "relatório em até 3 dias úteis após as evidências completas","sprint guiado de 7 dias",
    "teto de 6 clientes","Nunca pedimos sua senha","IA no bastidor"])
    assert(home.includes(required)||services.includes(required),
      "Oferta redesenhada: compromisso ausente: "+required);
  const futuro=read("assets/js/futuro.js");
  assert(futuro.includes("R$ 249/mês")&&futuro.includes("triagem gratuita assíncrona")&&
    !/R\$\s*500|20 minutos|diagnóstico gratuito/i.test(futuro),
    "Assistente de respostas prontas precisa falar a oferta redesenhada.");
  const portal=read("minha-proxiti/index.html"),portalJs=read("assets/js/minha-proxiti.js");
  assert(portal.includes("Prazos de resposta")&&portal.includes("Não há sessão para agendar")&&
    !portal.includes('id="customer-schedule-form"')&&!portal.includes("Modalidade"),
    "Portal: agendamento de sessão e modalidade precisam sair.");
  assert(!portalJs.includes("customer-request-modality")&&portalJs.includes('modality:"remote"'),
    "Portal: novo chamado sem escolha de modalidade, com o valor existente no payload.");
  assert(read("assets/js/site-requests.js").includes("mini-mapa de 1 página chega em até 2 dias úteis"),
    "Formulário: confirmação da triagem com prazo em dias úteis.");
}
console.log("PROXITI: oferta redesenhada — formato guiado, preços novos e ausência da oferta antiga.");

/* Revisão integral do texto da home (2026-12-22): frase do formato uma
   vez só, sem CMS sobrescrevendo a home com texto antigo, sem promessa
   de planilha e assistente/demo sem cauda de automação por segmento. */
{
  const FORMATO="Você executa com guia, a gente analisa, confere e assina o relatório. Ninguém entra no seu computador.";
  assert.equal(home.split(FORMATO).length-1,1,
    "Home: frase do formato deve aparecer uma vez (hero), sem repetição por seção.");
  assert(!home.includes("data-proxiti-content"),
    "Home: CMS não pode sobrescrever textos da home (valores antigos no banco).");
  assert(!home.includes("site-cms.js")&&!existsSync(new URL("../assets/js/site-cms.js",import.meta.url)),
    "Home: CMS inerte removido na etapa 9 (sem alvos data-proxiti-content).");
  for(const proibido of ["Nossa equipe analisará","Atendimento mediante solicitação",
    "Mediante contato","planilha do simulador","Quem perde tempo com o repetitivo",
    "automações de processos repetitivos","vendas, agenda e atendimento em um só lugar"])
    assert(!home.includes(proibido),"Home: resíduo da oferta antiga: "+proibido);
  assert(home.includes("(41) 8823-5598")&&home.includes("wa.me/554188235598"),
    "Home: telefone/WhatsApp oficiais presentes.");
  assert(home.includes("Piloto em construção")&&home.includes("sem preço, sem prazo e sem venda"),
    "Home: piloto declarado sem preço, prazo ou venda.");
  const futuroHome=read("assets/js/futuro.js"),demoHome=read("assets/js/agente-demo.js");
  assert(!futuroHome.includes("fazem parte do piloto")&&!futuroHome.includes("faz parte do piloto")&&
    !futuroHome.includes("O que você quer resolver")&&!futuroHome.includes("pede a planilha")&&
    !futuroHome.includes("Atendimento mediante solicitação"),
    "Assistente: sem cauda de automação por segmento, planilha ou atendimento mediante solicitação.");
  assert(demoHome.includes("Piloto em construção, sem preço, sem prazo e sem venda")&&
    demoHome.includes("demonstração roteirizada")&&!demoHome.includes("responde na hora"),
    "Demo: piloto declarado e sem promessa de resposta imediata.");
  console.log("PROXITI: revisão integral do texto da home (2026-12-22).");
}


/* Etapa 6 — canal da evidência sem promessa: enquanto o anexo no
   portal não estiver liberado na conta, o caminho declarado é o
   WhatsApp; retenção de 30 dias após a entrega declarada. */
{
  const servicos6=read("servicos/index.html"),atendimento6=read("atendimento/index.html"),
   duvidas6=read("duvidas/index.html"),privacidade6=read("privacidade/index.html");
  assert(servicos6.includes("pelo portal, quando o anexo estiver liberado na sua conta, ou pelo WhatsApp enquanto isso")&&
   atendimento6.includes("quando o anexo estiver liberado na sua conta, ou pelo WhatsApp enquanto isso"),
   "Etapa 6: serviços/atendimento precisam declarar o canal atual da evidência");
  assert(duvidas6.includes("apagamos as evidências em até 30 dias, salvo no acompanhamento mensal")&&
   privacidade6.includes("sem link público")&&
   privacidade6.includes("Apagamos as evidências em até 30 dias após a entrega"),
   "Etapa 6: retenção e privacidade das evidências declaradas");
  console.log("PROXITI: etapa 6 — evidência pelo portal quando liberado, WhatsApp enquanto isso.");
}

/* Etapa 7 — textos públicos de pagamento coerentes com o portal:
   50/50, devolução por atraso do relatório, mensalidade como
   combinar, chave Pix só pelo WhatsApp após o aceite e conferência
   manual. Nenhuma chave publicada/inventada em página pública. */
{
  const home7=read("index.html"),servicos7=read("servicos/index.html"),
   duvidas7=read("duvidas/index.html"),futuro7=read("assets/js/futuro.js");
  for(const [name,content] of [["home",home7],["serviços",servicos7],
    ["dúvidas",duvidas7],["assistente",futuro7]]){
   assert(content.includes("a chave Pix é enviada pelo WhatsApp após o aceite")||
     content.includes("A chave Pix é enviada pelo WhatsApp após o aceite"),
     "Etapa 7: "+name+" precisa dizer que a chave Pix vai pelo WhatsApp após o aceite.");
   assert(!/chave pix\s*[:=]\s*\S+/i.test(content)&&!content.includes("000201"),
     "Etapa 7: "+name+" não pode publicar chave Pix.");
  }
  assert(home7.includes("50% para começar e 50% na entrega do relatório")&&
   home7.includes("se atrasar, devolvemos o que foi pago")&&
   home7.includes("vencimento como combinar e sem cobrança automática")&&
   home7.includes("Casa Organizada: R$ 99 em pagamento único"),
   "Etapa 7: home precisa de 50/50, devolução, mensal como combinar e Casa único.");
  assert(servicos7.includes("50% para começar, 50% na entrega do relatório")&&
   servicos7.includes("se o relatório atrasar, devolvemos o que foi pago")&&
   servicos7.includes("Vencimento como combinar, sem cobrança automática")&&
   servicos7.includes("conferência é manual"),
   "Etapa 7: serviços precisa dos mesmos termos de pagamento.");
  assert(duvidas7.includes("Como eu pago depois de aceitar a proposta?")&&
   duvidas7.includes("declarado, aguardando conferência")&&
   duvidas7.includes("não há confirmação automática"),
   "Etapa 7: dúvidas precisa explicar o pagamento pós-aceite sem confirmação automática.");
  assert(futuro7.includes("não há cobrança nem confirmação automática"),
   "Etapa 7: assistente precisa responder pagamento sem inventar gateway.");
  console.log("PROXITI: etapa 7 — pagamento pós-aceite coerente, sem chave publicada.");
}

/* Etapa 8 — calculadora do simulador na página (sem pedir contato, sem
   promessa de economia), contador de visitas próprio agregado (sem
   cookie, sem terceiro, falha em silêncio) e privacidade dizendo a
   verdade dos três: calculadora local, contador e exportar/excluir. */
{
  const sim8=read("simulador/index.html"),simJs=read("assets/js/simulador.js"),
   analytics=read("assets/js/analytics.js"),priv8=read("privacidade/index.html");
  new Script(simJs,{filename:"simulador.js"});
  new Script(analytics,{filename:"analytics.js"});
  for(const required of ['id="simulador-calculadora"','id="simulador-horas"',
    'id="simulador-custo-hora"','id="simulador-pessoas"','id="simulador-resultado"',
    "Horas perdidas por semana","Custo estimado de cada hora","Calcular",
    "sem pedir contato","É uma estimativa sua"])
   assert(sim8.includes(required),"Etapa 8: simulador sem calculadora confortável: "+required);
  assert(sim8.includes("/assets/js/simulador.js")&&
   !sim8.includes("planilha de simulação é devolvida"),
   "Etapa 8: calculadora substitui a promessa de planilha devolvida.");
  assert(simJs.includes("(weekly * 52) / 12")&&simJs.includes("weekly * 52")&&
   simJs.includes("sem promessa de economia")&&simJs.includes("R$ 149")&&
   simJs.includes("R$ 249/mês")&&simJs.includes("pode não se pagar")&&
   !/fetch\(|XMLHttpRequest|sendBeacon/.test(simJs),
   "Etapa 8: conta mensal/anual local, comparação honesta e nada enviado.");
  for(const page of ["index.html","servicos/index.html","duvidas/index.html",
    "simulador/index.html","atendimento/index.html","cartao/index.html"])
   assert(read(page).includes("/assets/js/analytics.js"),
    "Etapa 8: contador próprio ausente em "+page);
  assert(analytics.includes("proxiti_pageview")&&analytics.includes("doNotTrack")&&
   analytics.includes("p_page: page")&&
   !/document\.cookie|localStorage|sessionStorage|navigator\.userAgent|document\.referrer/i.test(analytics)&&
   !/google-analytics|googletagmanager|plausible|umami|matomo/i.test(analytics),
   "Etapa 8: contador só com a página, sem cookie/identificador/terceiro.");
  for(const required of ["contador de visitas próprio","sem cookie de rastreamento",
    "Não guarda nome, e-mail, endereço IP, navegador",
    "totais agregados por página e dia","não armazena IP, user-agent, origem ou identificadores",
    "Não usamos Google Analytics",
    "calculadora do simulador roda só no seu navegador",
    "Meu perfil → Seus dados","em até 15 dias",
    "A exclusão não é imediata nem automática",
    "Versão atual: 22 de dezembro de 2026."])
   assert(priv8.includes(required),"Etapa 8: privacidade sem a verdade nova: "+required);
  console.log("PROXITI: etapa 8 — calculadora local, contador agregado próprio e privacidade atualizada.");
}

/* Etapa visual conforto (2026-12-22): camada única carregada por último
   em site, atendimento e portal — cantos redondos numa escala só,
   grafite sem neon, leitura com respiro, toque ≥48px, nada piscando. */
{
  const conforto=read("assets/css/conforto.css");
  assert.equal((conforto.match(/{/g)||[]).length,(conforto.match(/}/g)||[]).length,
    "conforto.css possui CSS incompleto.");
  for(const page of [...pages,"minha-proxiti/index.html"]){
    const html=read(page);
    const idx=html.indexOf("/assets/css/conforto.css?v=20261222-3");
    assert(idx>0,page+" não carrega a camada de conforto.");
    const cssLinks=[...html.matchAll(/href="[^"]+\.css[^"]*"/g)].map(m=>m.index);
    assert(idx-6===Math.max(...cssLinks),page+": conforto.css precisa ser o último CSS.");
  }
  for(const required of ["--cf-r-lg:24px","--cf-r-xl:32px","--paper:#0e131c",
    "--muted:#a8b8d0","font-size:1.0625rem","min-height:52px",
    "@media (max-width:760px)","prefers-reduced-motion:reduce",
    ".futuro-progress{display:none}","overflow-x:clip"])
   assert(conforto.includes(required),"conforto.css sem: "+required);
  assert(!/animation:[^;]*infinite/.test(conforto),
    "conforto.css não pode introduzir animação infinita.");
  console.log("PROXITI: etapa visual conforto — camada única por último, grafite calmo, cantos redondos, toque grande.");
}

/* Lote 1B (2026-12-22): defeitos visuais site/painel cliente —
   ícone "Minha PROXITI" proporcional em páginas internas, tabela de
   preços sem corte, um canal flutuante no máximo, cartão do portal
   sem rolagem interna e sem estouro horizontal. */
{
  const conforto=read("assets/css/conforto.css");
  for(const required of [
    ".header-account svg{",
    "width:21px;height:21px",
    ".pricing-table{",
    "table-layout:fixed",
    "white-space:normal;overflow-wrap:break-word",
    ".pricing-wrap{overflow:visible",
    ".ia-proxiti-botao,.ia-proxiti-toast,.ia-proxiti-painel{display:none!important}",
    "env(safe-area-inset-bottom)",
    "#customer-auth .auth-panel{",
    "height:auto;min-height:0;max-height:none;overflow:visible",
    '#customer-auth .auth-pane[aria-hidden="true"]{',
    ".customer-verify{",
    ".agente-demo{width:100%;max-width:min(560px,100%)}",
    ".hero-badge{left:16px"])
   assert(conforto.includes(required),"Lote 1B: conforto.css sem: "+required);
  const futuroJs1b=read("assets/js/futuro.js");
  assert(!futuroJs1b.includes("\n    iniciarAssistente();"),
    "Lote 1B: assistente flutuante não pode ser injetado (um canal no máximo).");
  assert(home.includes('class="floating-chat"'),
    "Lote 1B: o canal flutuante que fica é o chat real da home.");
  for(const page of [...pages,"minha-proxiti/index.html"])
   assert(read(page).includes("/assets/css/conforto.css?v=20261222-3"),
     "Lote 1B: "+page+" sem a versão nova da camada de conforto.");
  console.log("PROXITI: lote 1B — ícone proporcional, preços sem corte, um flutuante, portal sem rolagem interna.");
}

/* Lote 2 cliente/site (2026-12-22): piloto fora da primeira tela, canais
   unificados (WhatsApp principal, formulário registro, chat apoio),
   "computadores" sem jargão, triagem curta com e-mail comum, pagamento
   claro perto do preço, responsável com nome sem prova inventada e
   confirmação com protocolo e prazo. */
{
  const hero=home.slice(home.indexOf('id="inicio"'),home.indexOf('class="trust-rail"'));
  assert(!/piloto|agente-demo|banana-02/i.test(hero),
    "Lote 2: piloto/demo fora da primeira tela (hero).");
  assert(home.indexOf('id="piloto"')>home.indexOf('id="ia"')&&
    home.indexOf('id="agente-demo"')>home.indexOf('id="piloto"'),
    "Lote 2: bloco do piloto e demo depois dos pacotes.");
  assert(home.includes("Canal principal: WhatsApp")&&
    home.includes("O formulário registra o pedido com número de chamado")&&
    home.includes("chat é apoio"),
    "Lote 2: hierarquia de canais declarada na home.");
  assert((home.match(/button-accent/g)||[]).length<=6&&
    !home.includes('button button-secondary" href="/atendimento/?chat=1"'),
    "Lote 2: sem três CTAs competindo no contato (chat vira link de apoio).");
  for(const page of [...pages,"minha-proxiti/index.html"])
    assert(!/estaç/i.test(read(page)),"Lote 2: jargão 'estações' em "+page);
  for(const js of ["assets/js/futuro.js","assets/js/site-requests.js",
    "assets/js/agente-demo.js","assets/js/minha-proxiti.js","assets/js/support-thread.js"])
    assert(!/estaç/i.test(read(js)),"Lote 2: jargão 'estações' em "+js);
  assert(home.includes("até 3 computadores")&&home.includes("Até 5 computadores")&&
    services.includes("até 3 computadores")&&duvidas.includes("até 5 computadores"),
    "Lote 2: computadores no lugar de estações nos preços.");
  assert(!home.includes('name="cargo"')&&!home.includes('name="impacto"')&&
    !home.includes("E-mail corporativo")&&
    home.includes("Vale Gmail, Outlook ou outro e-mail que você usa"),
    "Lote 2: triagem curta, sem cargo e aceitando e-mail comum.");
  for(const required of ["50% para começar e 50% na entrega do relatório",
    "proposta simples por escrito no portal",
    "Nota fiscal e CNPJ:</strong> pendência declarada",
    "nenhum CNPJ é publicado porque ainda não há um para publicar",
    "Se não der para executar:",
    "não conseguir executar o que foi combinado — devolvemos o que foi pago"])
    assert(home.includes(required),"Lote 2: pagamento claro perto do preço: "+required);
  assert(services.includes("Nota fiscal e CNPJ:</strong> pendência declarada")&&
    duvidas.includes("nenhum CNPJ é publicado")&&
    termos.includes("Nota fiscal e CNPJ são pendência declarada"),
    "Lote 2: pendência de nota/CNPJ declarada sem inventar número.");
  assert(!/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/.test(home+services+duvidas+termos),
    "Lote 2: nenhum CNPJ inventado publicado.");
  assert(home.includes("Humberto Mennella Fernandes Coelho")&&
    duvidas.includes("Não publicamos depoimentos nem números de clientes inventados")&&
    home.includes("ainda não há caixa no domínio")&&
    home.includes("contato.proxiti@gmail.com")&&
    !/@proxiti\.com\.br/.test(home+services+duvidas),
    "Lote 2: responsável com nome, sem prova inventada e e-mail real declarado.");
  const req2=read("assets/js/site-requests.js");
  assert(req2.includes("Protocolo: chamado #")&&
    req2.includes("mini-mapa de 1 página chega em até 2 dias úteis")&&
    req2.includes("teto de 3 triagens por semana")&&
    home.includes("número do chamado (protocolo)"),
    "Lote 2: confirmação pós-formulário com protocolo, prazo e teto.");
  const atend2=read("atendimento/index.html");
  assert(atend2.indexOf("CANAL PRINCIPAL")<atend2.indexOf("REGISTRO · CHAMADO")&&
    atend2.indexOf("REGISTRO · CHAMADO")<atend2.indexOf("PILOTO · DEMONSTRAÇÃO"),
    "Lote 2: atendimento com WhatsApp primeiro e demo por último.");
  const futuro2=read("assets/js/futuro.js");
  assert(!futuro2.includes("topo da página")&&
    futuro2.includes("depois dos pacotes")&&
    futuro2.includes("Humberto Mennella Fernandes Coelho"),
    "Lote 2: assistente sem demo no topo e com responsável nomeado.");
  console.log("PROXITI: lote 2 cliente/site — piloto fora da primeira tela, canais unificados, computadores, triagem curta, pagamento claro, responsável nomeado, protocolo.");
}

/* Lote 3 cliente/painel (2026-12-22): portal com dono/data e jornada. */
{
  const portal3=read("minha-proxiti/index.html"),js3=read("assets/js/minha-proxiti.js");
  assert(portal3.includes("quem é o dono do próximo passo, desde quando e a data da previsão")&&
   portal3.includes("Aguardando PROXITI")&&
   portal3.includes("O link vale por 1 hora a partir do pedido")&&
   js3.includes("Aguardando você")&&js3.includes("Etapa atual: ")&&
   js3.includes("Previsão antes de enviar: "),
   "Lote 3: portal precisa de dono/data, jornada e link de 1 hora");
  assert(!/R\$\s*500|20\s*min|TI gerenciada|diagnóstico gratuito/i.test(portal3),
   "Lote 3: portal sem promessa da oferta antiga");
  console.log("PROXITI: lote 3 cliente/painel — dono/data, aguardando você/PROXITI, jornada com preço, link 1h.");
}

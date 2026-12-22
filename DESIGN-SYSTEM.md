# Sistema visual e editorial PROXITI — V3

## Direção

A PROXITI deve parecer uma operação técnica real, não:

- um template genérico de SaaS;
- uma assistência técnica com estética improvisada;
- um site de “cybersecurity” baseado em neon, cadeados e ameaças;
- uma empresa maior do que a operação realmente é.

A direção V3 é **institucional técnica com linguagem editorial**: base clara, seções escuras de contraste, visual original de infraestrutura, azul para orientação e laranja para chamadas comerciais.

## Paleta

### Light
- Papel: `#F6F7F9`
- Papel secundário: `#EEF1F5`
- Superfície: `#FFFFFF`
- Ink: `#0B1220`
- Texto: `#243044`
- Muted: `#5B6475`
- Linha: `#D9E0E9`
- Azul técnico: `#2F6DF6`
- Laranja de ação: `#F28C45`

### Dark
- Fundo: `#0B1220`
- Superfície: `#141F31`
- Texto: `#F7F8FA`
- Azul: `#67A2FF`
- Laranja: `#FFAD73`

## Função das cores

- **Azul:** navegação, orientação, links e estrutura técnica.
- **Laranja:** CTA comercial, destaque pontual e pontos de decisão.
- **Navy:** infraestrutura, processo e áreas de maior densidade técnica.
- **Cinzas quentes/frios:** criar hierarquia sem transformar tudo em caixas coloridas.

## Linguagem visual

- alternar áreas claras e escuras;
- usar ilustrações técnicas próprias, não stock photos;
- cantos moderados;
- bordas finas e sombras controladas;
- tipografia grande apenas quando a mensagem é concreta;
- não usar dashboard falso, gráfico inventado ou número decorativo;
- animação somente para navegação, carrossel ou feedback.

## Copy

### Regra principal

A primeira dobra deve dizer:
- o que a empresa faz;
- para quem;
- em qual região;
- como começa o atendimento.

### Evitar

- “soluções inovadoras”;
- “tecnologia de ponta”;
- “parceiro estratégico” sem contexto;
- “sua empresa blindada”;
- “não pare nunca”;
- “garantia de segurança”;
- métricas e SLAs sem evidência;
- frases conceituais que poderiam pertencer a qualquer empresa.

### Preferir

- computador, notebook, Wi-Fi, roteador, backup, acesso, conta, atualização;
- diagnóstico, escopo, autorização, execução;
- “descrever meu problema”, “ver escopo”, “comprar o guia”;
- informar preço quando o produto possui preço fixo;
- explicar por que um serviço variável não possui preço genérico.

## Diferencial

A PROXITI não se diferencia por declarar ser “a melhor”. Diferencia-se por tornar o processo comercial e técnico mais compreensível:

1. contexto;
2. diagnóstico;
3. escopo;
4. autorização;
5. execução;
6. orientação final.

## Carrossel

O carrossel existe para mostrar **cenários de atendimento**, não slogans. Deve:
- ter controles manuais;
- respeitar `prefers-reduced-motion`;
- pausar ao receber foco ou hover;
- manter texto completo fora de imagens.

## Imagens

As ilustrações institucionais atuais são SVGs originais do projeto. Evitar imagens externas quando não acrescentarem informação.

Quando um produto real já existir, **preferir prévias reais do próprio material a mockups genéricos**. A prévia deve provar que o produto existe sem expor páginas completas cujo conteúdo faça parte da entrega paga.

Para serviços, fotografias próprias de equipamentos ou ambientes podem ser adicionadas no futuro quando houver material real e autorização adequada. Não usar stock photo apenas para preencher espaço.

## V4 — Redesign 2026-12-06

Evolução da V3, não troca de marca: mesma paleta (grafite, azul, laranja),
mesmas fontes (Inter + Manrope) e mesma honestidade comercial. O que muda:

- **Imagens reais do tema:** fotos geradas no Canva substituem as ilustrações
  SVG do hero, do carrossel de cenários e da seção "PROXITI em casa".
  As fotos vivem em `assets/photos/*-canva.svg` (SVG que embute o JPEG
  otimizado), porque o fluxo de publicação via API não aceita binário.
  Logo oficial continua intacto (`assets/og-proxiti.jpg` / `favicon.svg`).
- **Personalidade no texto:** hero, cenários, entrada, contato e rodapé falam
  direto com a pessoa ("você"), sem jargão e sem vergonha de perguntar,
  conforme o documento de identidade do Instagram. Preços e promessas
  seguem a oferta redesenhada aprovada em 2026-12-21: triagem gratuita
  assíncrona, Raio-X R$ 149, acompanhamento R$ 249/mês e Casa Organizada
  R$ 99, sem sessão e sem ninguém entrar no computador do cliente.
- **Camada visual nova:** `assets/css/redesign-2026.css`, mobile-first —
  base no celular (botões mín. 48px, fonte 16px sem zoom, imagens com
  `aspect-ratio` e `object-fit: cover`), breakpoints em 390px / 660px / 861px,
  sem overflow horizontal, `prefers-reduced-motion` respeitado.

## Acessibilidade

- contraste AA como mínimo;
- foco visível;
- labels associados;
- HTML semântico;
- navegação por teclado;
- `prefers-reduced-motion`;
- conteúdo essencial nunca apenas em imagem;
- responsividade desde 320 px.

## V5 — "Futuro" (2026-12-07)

Evolução da V3/V4, não troca de marca: mesmos textos, preços, telefone e logo
oficial. O que muda é a experiência — o site passa a parecer um produto vivo,
não um documento.

- **Escuro neon como padrão:** fundo quase preto (`#05070d`), vidro fosco,
  ciano neon (`#22d3ee`) e azul (`#2f6df6`) como luz de orientação; laranja
  continua sendo a cor de ação comercial. O tema claro continua existindo
  (botão de tema) e recebe a mesma tipografia e os mesmos botões, em versão
  clara. Quem já salvou `light` continua no claro; visitante novo cai no escuro.
- **Tipografia:** "Space Grotesk" nos títulos (display) + Inter no texto.
  Fallback Manrope/Inter — se a fonte não carregar, nada quebra.
- **Camada nova, aditiva:** `assets/css/futuro.css` (carrega por último) +
  `assets/js/futuro.js`. Nada de texto, preço, telefone, link ou estrutura
  muda por causa dela; se o JS falhar, o site continua inteiro.
- **Vida:** aurora animada e grade técnica no hero, barra de progresso de
  rolagem, cards de vidro com linha de luz e brilho que segue o mouse,
  parallax sutil no hero, carrossel de exemplos no celular (grade no desktop).
- **Assistente com IA:** botão flutuante "Pergunte à IA" (canto inferior
  esquerdo, para não brigar com o chat da equipe à direita). Acompanha a
  navegação, reage à seção que o visitante está vendo, sugere o próximo passo
  e responde com os dados REAIS publicados no site. Regra dura: nunca inventa
  preço, endereço, convênio ou política — transfere para o WhatsApp. Voz
  PROXITI: direta, calorosa, humor levemente ácido, sem jargão.
- **Movimento com peso:** hovers e entradas com easing `cubic-bezier(.22, 1, .36, 1)`,
  rolagem suave com inércia nativa, sem exagero que trave o celular.
  `prefers-reduced-motion: reduce` desliga tudo.
- **Fora do escopo da V5:** `minha-proxiti/` (portal) e `cartao/` (cartão digital)
  são aplicações isoladas com geometria travada por testes Playwright — não
  recebem a camada V5 sem decisão explícita.
- **Regras que continuam valendo:** nenhum número, métrica ou resultado
  inventado (os únicos contadores animados são os de exemplo do demo do
  agente); carrossel com controles manuais, sem autoplay; texto completo fora
  de imagens; contraste AA; responsivo desde 320px, mobile primeiro.

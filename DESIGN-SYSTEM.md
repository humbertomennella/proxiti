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
  não mudam: R$ 500/mês só para empresas, avaliação gratuita de 20 min,
  doméstico com orçamento sob medida.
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

# Sistema visual e editorial PROXITI — Continuidade 2026

## Direção

Editorial técnica brasileira, madura e específica. Nada de SaaS genérico, cyber neon, cadeado, escudo, call center ou dashboard falso. A assinatura visual é o mapa de acessos com ramificações sutis de araucária: contas, backup, pessoas e vencimentos ligados a um responsável.

## Paleta

- Papel marfim: `#F3EFE6`
- Superfície: `#FFFAF0`
- Grafite quente: `#17201D`
- Azul-petróleo profundo: `#123F3C`
- Azul-petróleo de apoio: `#174F4A`
- Laranja queimado: `#B94F24`
- Laranja escuro para texto: `#8A3D1D`
- Linha: `#D8CDB8`

Tema escuro mantém a mesma hierarquia com grafite `#111713`, petróleo claro e laranja `#E58A5C`. Contraste AA é requisito, não acabamento.

## Tipografia

- Display: Fraunces.
- Texto e interface: Inter.
- Rótulos, números e metadados: IBM Plex Mono.

## Forma

- Cantos editoriais assimétricos: raio maior com um canto curto em cards e imagens.
- Bordas finas, sombras contidas, linhas de regra e números de seção.
- Ícones pequenos originais em `assets/icons/proxiti-icons.svg`, traço consistente de 1.7–1.9.
- Logo oficial preservado em `assets/icons/favicon.svg`; não redesenhar com IA.

## Copy

Primeira dobra precisa dizer o que faz, para quem, onde e como começa. Frase central:

> A PROXITI mapeia riscos, orienta a correção e confere evidências. Seu responsável executa dentro das contas da empresa; ninguém pede senha nem entra no seu computador. Não atendemos urgência, conserto ou visita técnica.

Proibido prometer empresa segura, monitoramento 24h, suporte completo, urgência resolvida, backup/recuperação garantidos, conformidade com LGPD, equipe de agentes 24h ou resultado comercial.

## Imagens

Fotos Banana previstas em `ASSETS.md`. Enquanto não chegam, usar apenas SVG original em código. Nunca stock genérico, tela com dado legível, senha, logo de terceiro ou métrica inventada.

## Acessibilidade e responsividade

- Desde 320 px, sem overflow horizontal.
- Alvos de toque de pelo menos 44 px; ações principais com 52 px.
- Foco visível, labels associados, estados de erro/sucesso anunciados.
- `prefers-reduced-motion` desliga movimento não essencial.
- Conteúdo essencial nunca só em imagem.

## Módulo-assinatura: Mapa Vivo da Continuidade

Módulo interativo vanilla HTML/CSS/JS integrado à home logo após o hero, sem framework e sem colisão com o site atual. A base conceitual veio do Claude gratuito e foi auditada/corrigida antes da publicação:

- Prefixo obrigatório de classes, ids e variáveis locais: `px-map-`.
- Ponto de integração: seção própria logo após o hero da home, sem substituir formulário, chat ou conteúdo essencial. Arquivos: `assets/css/mapa-vivo.css` e `assets/js/mapa-vivo.js`.
- Deve consumir a paleta e a tipografia acima, funcionar desde 320 px, ter alternativa estática legível sem JS e respeitar `prefers-reduced-motion`.
- Nenhum dado real, senha, métrica inventada ou promessa proibida. Interação apenas demonstrativa/educativa.
- Código externo só entra depois de auditoria de segurança, acessibilidade, desempenho e copy; nunca publicar código de terceiro sem revisão.

## Voz da empresa e conversão — 23/12/2026

- A PROXITI se apresenta como empresa, não como pessoa. Usar “Como a PROXITI conduz”, processo, registro e revisão responsável; nome do responsável legal fica em rodapé, privacidade, contrato e formalização quando necessário.
- Não inventar equipe, funcionários, clientes, depoimentos ou resultados. Experiência real só entra com autorização e contexto; exemplo de relatório é HTML/CSS fictício e identificado como fictício.
- Público inicial: imobiliárias independentes e escritórios profissionais pequenos de Curitiba, com 3 a 12 pessoas.
- Mensal de R$ 399: 1 revisão programada + até 4 chamados assíncronos/mês, resposta substantiva até o próximo dia útil. Chamado é uma dúvida ou tarefa de organização; sem urgência, visita, remoto ou execução.
- Qualificação curta: perfil, nome, empresa, preocupação, aceite de privacidade e WhatsApp OU e-mail. Pessoas e contexto são opcionais. WhatsApp abre conversa com resumo para confirmação do visitante, sem protocolo inventado; e-mail usa a Edge Function existente e gera protocolo.
- Chat flutuante no mobile é só ícone, respeita safe-area e some nas zonas do Mapa Vivo e do formulário para não cobrir campo, título ou opção.

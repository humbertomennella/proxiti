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
- Ícone oficial em `assets/icons/favicon.svg`: mapa de acessos em forma de araucária — tronco central, ramificações para pessoas/contas/backup e nó laranja queimado de responsável/prioridade sobre azul-petróleo. Sem letra P e sem gradiente genérico. Usar em header, footer, favicon, manifest, portal e cartão.

## Copy

Primeira dobra precisa dizer o que faz, para quem, onde e como começa. Frase central:

> Continuidade, sem jargão: saber quem acessa, quem é dono, onde está o backup e o que vence. Na organização, a PROXITI executa os itens técnicos aprovados; o cliente aprova acessos e decisões e valida o resultado em cerca de 1–2 horas distribuídas. No suporte, humano responde e executa remoto, visita ou conserto quando aprovado.

Proibido prometer empresa segura, monitoramento contínuo, humano 24h, urgência garantida, backup/recuperação garantidos, conformidade jurídica total com LGPD, equipe inventada ou resultado comercial.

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
- Essencial de R$ 399/mês, sem fidelidade: revisão mensal de 45–60 minutos com relatório de 1 página, IA de apoio, até 4 atendimentos humanos/mês; quando um exige remoto simples, usa uma das até 4 sessões de até 30 min incluídas, não acumulativas, com primeira resposta humana em até 4 horas úteis. Cancelamento para o ciclo seguinte, sem reembolso proporcional salvo contrato diferente. Visita e remoto além do incluído ou mais complexo à parte, com exemplo de custo total publicado.
- Qualificação curta: nome, empresa, preocupação, canal e aceite. WhatsApp pede só o número, com e-mail opcional; com e-mail, Edge Function gera protocolo; só WhatsApp abre conversa com resumo e referência local nomeada, sem fingir protocolo.
- Chat flutuante no mobile é só ícone, respeita safe-area e some nas zonas do Mapa Vivo e do formulário para não cobrir campo, título ou opção.

## Suporte técnico — 23/12/2026
- Chamado pelo site apenas para clientes cadastrados, na Minha PROXITI; visitante usa qualificação específica de suporte/conserto. Primeira resposta humana em até 4 horas úteis; operação impedida é priorizada para proposta de horário no mesmo dia útil, com horário confirmado na resposta. IA apenas apoia orientação breve. Resposta, agendamento e resolução são conceitos separados.
- Escopo: software, configuração, Wi-Fi, impressora, Windows, Linux e formatação. Hardware só em casos isolados após avaliação.
- Preços “a partir de” publicados na home/serviços; preço final, escopo e horário aprovados antes de remoto/visita. Urgência fora do horário comercial mediante disponibilidade e confirmação prévia, a partir de R$ 299/h; atendimento de madrugada não integra a oferta padrão.
- Privacidade operacional: consentimento, acesso mínimo, registro, sem senha/código sem necessidade; equipamento com dados só formatado com backup confirmado/autorização; novo/vazio com aceite de risco. Não afirmar conformidade jurídica total com LGPD.

## Lote máximo honesto — 23/12/2026
- CTA único: “Pedir qualificação gratuita” (com canal no botão do formulário). Retorno em até 4 horas úteis.
- Hero sem capacidade como escassez; divisão organização assistida × suporte executado na primeira dobra.
- Mapa Vivo com cenário específico de canal em celular pessoal; amostra ilustrativa do diagnóstico; custo total do Essencial com exemplo.
- E-mail em domínio próprio só entra se MX/SPF/DKIM/DMARC e envio/recebimento forem provados; sem isso, Gmail permanece e o bloqueio é registrado.


## Lote profundo 23/12/2026

- Hero com três caminhos: organizar acessos/backup, suporte/conserto e diagnóstico.
- Mapa Vivo com seleção local de sintomas e prioridade personalizada, sem envio ou salvamento de dados.
- Âncoras com `scroll-margin-top` abaixo do header fixo; linha de urgência da tabela em largura total.
- Implantação assistida executada pela PROXITI nos itens técnicos aprovados, com 1–2 horas do cliente para aprovações e validações; Essencial com resposta humana em até 4 horas úteis, até 4 atendimentos humanos e até 4 remotos simples incluídos/mês, não acumulativos.
- Funil único com protocolo real; WhatsApp é canal de resposta/continuação, não etapa obrigatória.

## Coerência comercial — 23/12/2026

- Três caminhos: quem não sabe o tamanho do problema começa pelo diagnóstico; organização é implantação após diagnóstico/proposta; suporte/conserto é atendimento técnico.
- Amostra do diagnóstico inclui tempo/custo provável, ferramentas/licenças e item não verificado, sempre identificada como fictícia.
- Responsável técnico: Segurança da Informação pela Bradesco; bootcamp de Cibersegurança DIO/Santander em andamento. Não afirmar ADS concluído, anos de experiência ou clientes inexistentes.

## Lote completo — 23/12/2026
- Três caminhos com preço e próximo passo: diagnóstico R$ 149; implantação R$ 899/R$ 1.499 após diagnóstico/proposta; suporte avulso com remoto a partir de R$ 129 e visita em Curitiba a partir de R$ 199.
- Diagnóstico abatido em até 15 dias. Implantação: relógio de 14 dias após proposta aceita, agenda e acessos mínimos; pausa por aprovação atrasada registrada com novo prazo.
- Essencial: até 4 atendimentos humanos/mês; quando um exige remoto simples, usa uma das até 4 sessões incluídas. Resposta humana em até 4 horas úteis; descumprimento pela PROXITI gera 1 remoto simples adicional no ciclo. Sábado/noite/feriado sem plantão garantido, com solicitação registrável e execução só após disponibilidade, horário e teto confirmados.
- Mapa Vivo ordena todos os sintomas em “Resolver agora” ou “Reduzir risco”, sem coleta. Amostra do diagnóstico tem leitura resumida, detalhe expansível e pilha mensal provável como estimativa a cotar.
- Formulário sem perfil pré-marcado e com erro inline por campo. FAQ independente, âncoras abaixo do header, no-JS visível e ícone araucária/mapa reforçado para tamanhos pequenos.

## Lote final 10/10 — 23/12/2026
- Sábado sem plantão inventado: urgência registrável com impacto/canal/retorno; execução só após disponibilidade, horário e teto confirmados, a partir de R$ 299/h; sem confirmação, prioridade no próximo dia útil.
- Revisão mensal definida: 45–60 min da PROXITI, 15–30 min do cliente, checklist de acessos/titulares/backup/vencimentos, relatório de 1 página em até 2 dias úteis e amostra de restauração trimestral.
- Custo total ilustrativo com ferramentas: R$ 399–479/mês enxuto e R$ 479–649/mês completo, sempre identificado como orçamento a cotar.
- Mapa alimenta preocupação e contexto visível do formulário, sem repetir a primeira prioridade na lista. Agenda/capacidade consultável na qualificação, sem escassez falsa.

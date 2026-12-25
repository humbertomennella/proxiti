# Sistema visual e editorial PROXITI — Duas portas, uma mesa

Decisões de 23–25/12/2026: linguagem simples, consultoria e suporte técnico separados e experiência “Duas portas, uma mesa”. A campanha antiga “As chaves são suas” e o jargão “continuidade digital” estão **aposentados** — não usar em manchete, botão, arte ou texto, porque confundiam até o dono da PROXITI.

## Frase central e as duas portas

Manchete: **“Tecnologia organizada. Problema resolvido.”** Explicação completa, sempre que houver espaço: **“A PROXITI organiza a tecnologia da sua empresa e resolve os problemas técnicos quando eles aparecem.”** Princípio da mesa: **cada coisa tem dono, lugar e próximo passo**.

Logo abaixo, duas portas com o mesmo peso visual, sem uma esconder a outra:

1. **“Quero organizar minha empresa”** — consultoria: diagnóstico, organização em 14 dias e Essencial mensal.
2. **“Preciso de suporte técnico”** — suporte executado pela PROXITI: remoto, visita em Curitiba/região, Wi-Fi/impressora, formatação com backup confirmado.

Público nomeado sem rodeio: imobiliárias independentes, advocacia e corretoras de seguros independentes de Curitiba, de 3 a 12 pessoas. Telefone visível: **(41) 8823-5598**.

## Direção visual

Editorial técnica brasileira, madura e específica. Nada de SaaS genérico, cyber neon, cadeado, escudo, call center, dashboard falso ou foto genérica de escritório com chips por cima. A assinatura visual continua sendo a araucária/mapa: tronco central, ramificações para pessoas, contas, backup e vencimentos e nó laranja de responsável — como desenho, sem virar metáfora no texto.

## Paleta

Paleta Araucária Editorial:

- Marfim dominante: `#F6F0E4`
- Papel/superfície: `#FFFCF5`
- Grafite quente: `#29241F`
- Petróleo estrutural: `#0F3D42`
- Laranja de texto/ação: `#A84314`
- Laranja de assinatura: `#C75B26` (sinal raro: TI, nó do símbolo e preço de entrada; não usar como texto pequeno sem medir contraste)
- Areia/linha: `#E7DCC8`
- Pêssego de apoio no escuro: `#EFC3A6`

Tema escuro mantém petróleo profundo, marfim e pêssego. Contraste AA é requisito, não acabamento.

## Tipografia

- Display: Fraunces, só em títulos grandes.
- Texto, interface, preço e formulário: Inter.
- Rótulos, protocolo e metadados: IBM Plex Mono.

## Forma

- Cantos editoriais assimétricos: raio maior com um canto curto em cards e imagens.
- Bordas finas, sombras contidas, linhas de regra e números de seção.
- Ícones pequenos originais em `assets/icons/proxiti-icons.svg`, traço consistente de 1.7–1.9.
- Símbolo oficial simplificado em `assets/icons/favicon.svg` e variantes em `assets/brand/`: araucária/mapa com tronco, ramificações e nó laranja de assinatura. Grafia: **PROXITI** no wordmark, **Proxiti** em texto corrido, `proxiti` em domínio/arquivo; pronúncia **pro-XÍ-ti**. Não usar “PROXI TI” nem “ProxiTI” como nome exibido. Logo final sempre em vetor.

## Copy — regras de linguagem simples

- Escrever como se explica para o dono da imobiliária ou do escritório, sem jargão: “quem usa o quê”, “backup testado”, “o que acontece quando alguém sai”, “a impressora parou”.
- Cada lado tem sua seção, seus preços e seu botão. Nunca misturar preço de consultoria com preço de suporte na mesma tabela.
- Preço de suporte sempre com “a partir de” e condição ao lado (remoto/visita, Curitiba/região, backup confirmado, peça à parte).
- Atendimento 24h aparece com os três níveis e prazos escritos por extenso: **Agora** (confirmação humana em até 2h das 7h às 23h (madrugada até 9h)), **Hoje** (até 4h corridas, 7h–23h) e **Pode esperar** (até 4h úteis, seg–sex 9h–18h). Deixar claro que confirmação não é resolução e que a IA faz a primeira leitura.
- Exemplo concreto antes de conceito: corretor que saiu com o WhatsApp da empresa no celular pessoal; escritório que não sabe quem tem acesso ao sistema; sábado com a impressora parada e cliente esperando.
- Proibido: metáfora da campanha aposentada, “continuidade digital”, “qualificação”, “soluções completas”, “sem preocupações”, “suporte ilimitado”, promessa de empresa segura e qualquer cliente/depoimento inventado.
- Formulário pergunta primeiro qual porta a pessoa quer — organizar a empresa ou suporte técnico — e só depois os detalhes daquele lado.

## Histórico aposentado (não usar)

Até 23/12/2026 a abertura vendia a campanha antiga como peça central. Essa direção foi aposentada pela decisão de dois lados em linguagem simples e substituída em 25/12/2026 por “Duas portas, uma mesa”: categoria e território primeiro, duas portas com preço, segurança curta e mesa petróleo com dono/lugar/próximo passo.


## Minha PROXITI — entrada deslogada (2026-12-25)

- Login/cadastro/recuperação usam a mesma mesa do site: **cada coisa tem dono, lugar e próximo passo**.
- Desktop: mesa petróleo à esquerda e formulário em papel à direita. Mobile: formulário primeiro; explicação e mesa depois, sem foto genérica empurrando a ação para fora da dobra.
- A camada visual vive em `assets/css/minha-proxiti-auth-entry.css`, escopada em `#customer-auth`, depois de `proxiti-2026.css`. Ela não redefine autenticação, Supabase, portal interno, Central ou chat.
- IDs, `autocomplete`, validação, honeypot, slider com `inert`/`aria-hidden`, mensagens neutras de magic link/recuperação e regras de senha são contratos preservados.
- Mostrar/ocultar senha, foco ao trocar de modo, `aria-invalid`, `aria-busy` e altura do viewport conforme o formulário ativo são melhorias de acessibilidade da entrada; não criam recurso novo de conta.


## Minha PROXITI — portal interno logado (2026-12-25)

- O início responde nesta ordem: o que precisa do cliente, o que está em andamento, qual é o próximo passo/prazo e onde pedir ajuda. Métricas são atalhos discretos, não dashboard genérico.
- Chamados, detalhe/conversa, novo chamado, propostas, equipamentos, agenda/prazos, atendimento/avaliação e perfil usam a mesma mesa petróleo, papel marfim, laranja raro, Fraunces em títulos, Inter na interface e IBM Plex Mono em rótulos/status.
- A camada visual vive em `assets/css/minha-proxiti-portal-interno.css`, escopada em `#customer-app` e `#customer-verify`, depois da entrada deslogada. Ela não redefine autenticação, Supabase, RLS, Edge Functions, Central, agentes, preços ou oferta.
- IDs, rotas/âncoras internas, formulários, uploads/evidências, polling, aceite de proposta, sessão e entrada login/cadastro são contratos preservados. Foco ao trocar de tela, retorno de foco e `aria-busy` são melhorias de apresentação/acessibilidade, sem recurso novo inventado.

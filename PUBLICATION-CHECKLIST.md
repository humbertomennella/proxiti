# Checklist de publicação PROXITI

Sistema vigente desde 25/12/2026: **Duas portas, uma mesa** — “Tecnologia organizada. Problema resolvido.”; grafia PROXITI/Proxiti, pronúncia pro-XÍ-ti; públicos iniciais imobiliárias independentes, advocacia e corretoras de seguros independentes de 3 a 12 pessoas em Curitiba e região. Preços e limites abaixo continuam os publicados.

Decisão de 23/12/2026: site reescrito em linguagem simples, dois lados separados. A campanha antiga “As chaves são suas” e o jargão “continuidade digital” estão **aposentados** e não podem aparecer na vitrine.

## Verdade comercial

- [ ] Frase central igual em todo o site: “A PROXITI organiza a tecnologia da sua empresa e resolve os problemas técnicos quando eles aparecem.”
- [ ] Duas portas com o mesmo peso: “Quero organizar minha empresa” (consultoria) e “Preciso de suporte técnico”.
- [ ] Nichos: imobiliárias independentes, advocacia e corretoras de seguros independentes de Curitiba, 3–12 pessoas.
- [ ] Consultoria com preços e condições certos: diagnóstico R$ 149 (relatório em até 2 dias úteis após material completo; abatido da organização em até 15 dias); organização 14 dias corridos R$ 899 até 5 pessoas / R$ 1.499 até 12 (início após contrato, responsável nomeado, agenda, lista inicial, titulares, acessos mínimos sem senha e janela de teste de backup; pausa por atraso essencial do cliente >1 dia útil; PROXITI executa, cliente aprova/valida 1–2h); Essencial R$ 399/mês (revisão mensal 45–60 min, relatório de 1 página em até 2 dias úteis, IA na primeira leitura, 4 créditos remotos simples até 30 min, 1 acumulável/teto 5/aviso 7 dias, cancelamento preserva o ciclo pago).
- [ ] Suporte técnico executado pela PROXITI, preços “a partir de”: remoto R$ 129/30 min, R$ 179/1h, hora adicional R$ 149; visita R$ 199 Curitiba / R$ 249 região, hora adicional R$ 149; formatação só com backup confirmado R$ 249; Wi-Fi/impressora R$ 129 remoto / R$ 229 presencial; diagnóstico de hardware R$ 129 abatido se executar; SSD/memória R$ 149 + peça; urgência a partir de R$ 299/h mediante disponibilidade e confirmação prévia.
- [ ] Atendimento 24h, todos os dias, com prazos certos: IA faz a primeira leitura; humano confirma Agora em até 2h das 7h às 23h (madrugada até 9h), Hoje em até 4h corridas das 7h às 23h, Pode esperar em até 4h úteis seg–sex 9h–18h. Confirmação não é resolução; sem humano instantâneo garantido nem monitoramento contínuo.
- [ ] Capacidade declarada sem escassez falsa: 2 organizações/mês e 5 clientes mensais.
- [ ] Sem CNPJ/nota/Pix da empresa afirmados antes de existirem; formalização antes de cobrar ou coletar evidências.
- [ ] Sem cliente, depoimento, logo ou prova inventados.
- [ ] Telefone `(41) 8823-5598` e e-mail `contato.proxiti@gmail.com` conferidos.
- [ ] Busca nas páginas públicas e nos documentos pelo termo da campanha aposentada e pelo jargão aposentado (grep -in nos arquivos de documentação e nas páginas): só pode restar menção histórica de aposentadoria.

## Antes de publicar

- [ ] `node tests/site-ui.mjs`
- [ ] `node tests/customer-workspace-v19-integrity.mjs`
- [ ] Testes funcionais com Supabase/Edge Function mockados e analytics bloqueado.
- [ ] Screenshots desktop e mobile das páginas-chave inspecionados, incluindo as duas portas na primeira dobra.
- [ ] Menu mobile, tema, FAQ, modal, chat e formulário exercitados sem criar dado real; formulário pergunta a porta primeiro.
- [ ] Links internos, canonical, sitemap, manifest e OG conferidos.
- [ ] Busca por oferta antiga nas páginas públicas sem resíduo promocional (campanha aposentada, preços velhos, formatação sem backup, nível “Pode esperar” errado).
- [ ] Drive conferido pelas imagens Banana antes de fechar a integração.

## Depois de publicar

- [ ] HTTP e conteúdo ao vivo conferidos em `proxiti.com.br`.
- [ ] Asset novo servido sem mistura de cache.
- [ ] Desktop e mobile renderizados a partir da URL pública.
- [ ] Relatório separa publicado, verificado em navegador e confirmado no aparelho de Humberto.

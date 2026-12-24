# Checklist de publicação PROXITI

## Verdade comercial

- [ ] Nichos: imobiliárias independentes e escritórios profissionais pequenos de Curitiba, 3–12 pessoas.
- [ ] Preços: diagnóstico R$ 149; implantação R$ 899/R$ 1.499; Essencial R$ 399/mês com revisão, IA de apoio, 4 créditos mensais de atendimento remoto simples de até 30 min, com 1 crédito acumulável para o ciclo seguinte.
- [ ] Capacidade: 2 implantações/mês e 5 clientes mensais.
- [ ] Suporte cadastrado 24h todos os dias, IA orienta o simples e humano confirma pelo nível do caso; visitante com primeira conversa específica; sem humano instantâneo garantido, monitoramento contínuo ou senha desnecessária.
- [ ] Sem CNPJ/nota/Pix da empresa afirmados antes de existirem.
- [ ] Telefone `(41) 8823-5598` e e-mail `contato.proxiti@gmail.com` conferidos.

## Antes de publicar

- [ ] `node tests/site-ui.mjs`
- [ ] `node tests/customer-workspace-v19-integrity.mjs`
- [ ] Testes funcionais com Supabase/Edge Function mockados e analytics bloqueado.
- [ ] Screenshots desktop e mobile das páginas-chave inspecionados.
- [ ] Menu mobile, tema, FAQ, modal, chat e formulário exercitados sem criar dado real.
- [ ] Links internos, canonical, sitemap, manifest e OG conferidos.
- [ ] Busca por oferta antiga nas páginas públicas sem resíduo promocional.
- [ ] Drive conferido pelas imagens Banana antes de fechar a integração.

## Depois de publicar

- [ ] HTTP e conteúdo ao vivo conferidos em `proxiti.com.br`.
- [ ] Asset novo servido sem mistura de cache.
- [ ] Desktop e mobile renderizados a partir da URL pública.
- [ ] Relatório separa publicado, verificado em navegador e confirmado no aparelho de Humberto.

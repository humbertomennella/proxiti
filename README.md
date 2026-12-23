# PROXITI

Site da PROXITI: continuidade e controle digital para imobiliárias independentes e escritórios profissionais pequenos de Curitiba, com 3 a 15 pessoas.

**Site:** https://proxiti.com.br/

## Oferta de validação aprovada em 23/12/2026

- Qualificação curta e gratuita para verificar encaixe.
- Diagnóstico: **R$ 149**, relatório em até 2 dias úteis após material completo; abatido da implantação se contratar em até 7 dias; reembolso se o relatório não for entregue no prazo após material completo.
- Implantação guiada de 14 dias: **R$ 899** até 5 pessoas; **R$ 1.499** até 12 pessoas.
- Acompanhamento mensal: **R$ 399/mês**, revisão programada e suporte assíncrono em dias úteis. Limite de chamados declarado na proposta antes da assinatura.
- Capacidade inicial: máximo de **2 implantações/mês** e **5 clientes mensais**, com fila declarada.

A PROXITI mapeia riscos, orienta a correção e confere evidências. Um responsável nomeado do cliente executa dentro das contas da empresa. Não há urgência, conserto, visita técnica, sessão remota, monitoramento contínuo ou pedido de senha.

Humberto ainda não tem CNPJ; a SLU está preparada para abertura no primeiro aceite. Contratação, pagamento e coleta de evidências só depois de formalização, proposta e contrato concluídos. Não publicar CNPJ, nota ou Pix da empresa antes de existirem.

## Estrutura

- `/` — posicionamento, preços, limites e qualificação.
- `/servicos/` — entregáveis e contratação.
- `/duvidas/` — perguntas frequentes.
- `/atendimento/` — chat registrado e canais.
- `/minha-proxiti/` — portal do cliente.
- `/cartao/` — cartão digital.
- `/privacidade/`, `/termos/`, `/contato-seguranca/` — documentos públicos.
- `/simulador/` — rota aposentada com redirecionamento para `/servicos/`.

## Tecnologia e contratos que não podem quebrar

HTML/CSS/JS sem framework, GitHub Pages. Formulário, chat e portal usam a Edge Function `proxiti-support`; não alterar actions, payloads, IDs, chaves de storage ou marcadores sem mudar backend e testes juntos. Testes funcionais devem mockar Supabase/Edge Function e bloquear analytics real.

## Imagens

As fotos Banana da reformulação ainda não chegaram ao Drive na publicação estrutural. As posições estão marcadas com `data-banana-file` e usam ilustrações SVG originais provisórias. Troca futura: salvar em `assets/photos/` com os nomes previstos, inspecionar, otimizar e trocar apenas o `src` correspondente. Ver `ASSETS.md`.

## Contato

- Telefone/WhatsApp: **(41) 8823-5598**
- E-mail: **contato.proxiti@gmail.com**
- Curitiba/PR

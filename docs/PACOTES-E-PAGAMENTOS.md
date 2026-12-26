# Pacotes PROXITI e liberação

Regra: cadastro ou solicitação não ativa plano. O guia pode ser lido antes; o conteúdo do pacote só aparece como liberado com concessão `ativa`.

## Ordem e pacotes

1. Diagnóstico — R$ 149.
2. Essencial — R$ 399/mês.
3. Organização em 14 dias — R$ 899 até 5 pessoas · R$ 1.499 até 12.

Cada pacote guarda preço, incluído, não incluído, próximo passo, prazo e como usar. O painel pode incluir/remover serviços e alterar textos/preço/ordem/ativo. Ao liberar, a concessão guarda uma foto (`package_snapshot`) do pacote naquele momento; edição posterior não reescreve silenciosamente o que o cliente contratou.

## Manual (funciona sem provedor)

Cliente solicita na Minha PROXITI → fica `solicitada` → Humberto confere Pix/comprovante → Painel → Planos e pacotes → escolhe cliente/plano → registra método/referência → libera. O cliente vê o conteúdo na hora ao atualizar/entrar.

## Automático (preparado, não ativo sem provedor)

Não há provedor, CNPJ/Pix de cobrança, checkout ou segredo configurado neste lote; portanto `automatic_enabled=false` e nenhuma cobrança é inventada.

Para ativar depois:

1. Formalizar recebimento/nota/contrato e escolher provedor.
2. Publicar `supabase/functions/proxiti-payment-webhook` com `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `PROXITI_WEBHOOK_SECRET` somente nos segredos da função.
3. Adaptar a verificação de assinatura ao provedor escolhido antes de expor a URL. O modelo atual exige segredo compartilhado e não deve ser tratado como assinatura específica de um provedor ainda não escolhido.
4. Checkout deve enviar `user_id` e `plan_id` como referência externa verificável.
5. Webhook confirmado chama `proxiti_payment_webhook_apply` (somente `service_role`), idempotente por provedor + id externo, e libera na hora. Estorno encerra.
6. Só então salvar provedor/URL HTTPS e ligar automático no painel.

## Banco

Aplicar `supabase/pacotes_planos_v22.sql` depois da V21. A migração desativa imediatamente a assinatura Essencial de Humberto, sem cobrança, conforme ordem dele.

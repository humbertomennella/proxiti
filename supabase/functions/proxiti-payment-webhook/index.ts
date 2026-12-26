// Modelo de webhook PROXITI. NÃO publicar antes de escolher o provedor e
// adaptar a verificação de assinatura dele. Segredos só no ambiente da função.
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const secret = Deno.env.get("PROXITI_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !supabaseUrl || !serviceRole) return json({ error: "webhook_not_configured" }, 503);
  if (req.headers.get("x-proxiti-webhook-secret") !== secret) return json({ error: "unauthorized" }, 401);

  const event = await req.json().catch(() => null);
  if (!event?.provider || !event?.external_id || !event?.user_id || !event?.plan_id || !event?.status) {
    return json({ error: "invalid_event" }, 400);
  }
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/proxiti_payment_webhook_apply`, {
    method: "POST",
    headers: {
      apikey: serviceRole,
      authorization: `Bearer ${serviceRole}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      p_provider: event.provider,
      p_external_id: event.external_id,
      p_user: event.user_id,
      p_plan: event.plan_id,
      p_status: event.status,
      p_amount_cents: event.amount_cents ?? null,
      p_payload: event.payload ?? {},
      p_ends_at: event.ends_at ?? null,
    }),
  });
  const body = await response.json().catch(() => ({}));
  return json(body, response.ok ? 200 : 502);
});

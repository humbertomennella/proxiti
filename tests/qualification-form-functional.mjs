import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const mime = { ".html":"text/html; charset=utf-8", ".js":"application/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".svg":"image/svg+xml", ".webmanifest":"application/manifest+json" };
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, "http://localhost").pathname;
    const target = resolve(root, "." + decodeURIComponent(pathname.endsWith("/") ? pathname + "index.html" : pathname));
    if (!target.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
    const data = await readFile(target);
    res.writeHead(200, { "content-type": mime[extname(target)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  } catch { res.writeHead(404); res.end("not found"); }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const base = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const calls = [], errors = [];
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/rest/v1/rpc/proxiti_pageview", (route) => route.abort());
  await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await page.route("https://qbqfbrbbsvpftmtfhfab.supabase.co/functions/v1/proxiti-support", async (route) => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: {
        "access-control-allow-origin": base,
        "access-control-allow-methods": "POST,OPTIONS",
        "access-control-allow-headers": "apikey,content-type,accept"
      }});
    }
    const body = route.request().postDataJSON();
    calls.push(body);
    await route.fulfill({
      status: 201, contentType: "application/json",
      headers: { "access-control-allow-origin": base },
      body: JSON.stringify({ id: "00000000-0000-4000-8000-000000000999", access_token: "a".repeat(64), reference: 99 })
    });
  });

  await page.goto(base + "/?necessidade=suporte", { waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("#area").inputValue(), "Preciso de suporte ou conserto", "Visitante de suporte entra com preocupação pré-selecionada");
  assert.equal(await page.locator('input[name="segmento"]:checked').count(), 0, "Perfil começa sem pré-marcação");
  await page.check('input[name="px-symptom"][value="canal-pessoal"]');
  await page.check('input[name="px-symptom"][value="backup"]');
  assert.equal(await page.locator("#area").inputValue(), "Preciso de suporte ou conserto", "Antes do clique, Mapa não altera o formulário");
  assert.equal(await page.locator("#sintoma").inputValue(), "", "Antes do clique, nada é copiado");
  assert.equal(await page.locator("#map-context-summary").isHidden(), true, "Resumo só aparece após copiar");
  assert((await page.locator("[data-px-map-effort]").textContent()).includes("2–4h"), "Mapa estima esforço do primeiro passo");
  const resultList = await page.locator("[data-px-map-result-list]").textContent();
  assert(!resultList.includes("Canal da empresa em conta pessoal"), "Lista não repete a primeira prioridade");
  assert(!resultList.includes("2. Backup"), "Numeração do Mapa não duplica");
  await page.locator('[data-px-map-result-cta]').first().click();
  await page.waitForFunction(() => location.hash === "#formulario");
  assert.equal(await page.locator("#area").inputValue(), "Acessos e senhas desorganizados", "Clique copia a preocupação");
  assert((await page.locator("#sintoma").inputValue()).includes("1. Canal da empresa em conta pessoal"), "Clique copia o contexto");
  assert((await page.locator("#sintoma").inputValue()).includes("2. Backup sem restauração provada"));
  assert.equal(await page.locator("#map-context-summary").isVisible(), true, "Prioridades ficam visíveis no formulário");
  assert.equal(await page.locator("#area-field").isHidden(), true, "Select redundante recolhe quando Mapa preenche");
  assert((await page.locator("#map-main-concern").textContent()).includes("Acessos e senhas desorganizados"));
  await page.evaluate(() => document.querySelector("#mapa-vivo").scrollIntoView());
  await page.uncheck('input[name="px-symptom"][value="canal-pessoal"]');
  await page.uncheck('input[name="px-symptom"][value="backup"]');
  assert.equal(await page.locator("#sintoma").inputValue(), "", "Desmarcar limpa só o contexto gerado pelo Mapa");
  await page.check('input[name="px-symptom"][value="canal-pessoal"]');
  await page.check('input[name="px-symptom"][value="backup"]');
  assert.equal(await page.locator("#sintoma").inputValue(), "", "Remarcar sem novo clique não copia de novo");
  await page.locator('[data-px-map-result-cta]').first().click();
  await page.waitForFunction(() => location.hash === "#formulario");
  assert.equal(await page.locator("#checkup-modal").count(), 0, "Mapa vai direto ao formulário, sem diálogo intermediário");
  assert.equal(await page.locator("#contato #pre-diagnostico-form").count(), 1);
  await page.evaluate(() => { document.querySelector(".form-optional").open = false; });

  await page.evaluate(() => {
    window.__openedUrls = [];
    window.open = (url) => { window.__openedUrls.push(String(url)); return {}; };
  });
  assert.equal(await page.locator(".form-optional").evaluate((el) => el.open), false, "Detalhes opcionais podem ser recolhidos sem perder o resumo do Mapa");
  await page.waitForTimeout(1200); // rolagem suave até o formulário assenta antes de interagir
  await page.locator(".form-optional summary").scrollIntoViewIfNeeded();
  await page.locator(".form-optional summary").click();
  await page.waitForFunction(() => document.querySelector(".form-optional")?.open === true);
  await page.locator('label.segment-option:has(input[name="segmento"][value="Escritório profissional pequeno"])').click();
  assert.equal(await page.locator('input[name="segmento"][value="Escritório profissional pequeno"]').isChecked(), true, "Segmento marca pelo rótulo visível");
  assert.equal(await page.locator('input[name="contato_preferido"][value="email"]').isChecked(), true, "E-mail/protocolo é padrão recomendado");
  await page.locator('input[name="contato_preferido"][value="whatsapp"]').check();
  await page.fill("#solicitante-nome", "Pessoa de Teste");
  await page.fill("#empresa", "Escritório Teste");
  await page.fill("#solicitante-telefone", "(41) 99999-0000");
  await page.fill("#solicitante-email", "teste@example.com");
  await page.locator("#map-edit-area").click();
  assert.equal(await page.locator("#area-field").isVisible(), true, "Botão reabre select para trocar preocupação");
  await page.selectOption("#area", { label: "Preciso de suporte ou conserto" });
  assert.equal(await page.locator("#solicitante-email").isDisabled(), false, "E-mail registra o pedido mesmo com resposta por WhatsApp");
  assert.equal(await page.locator("#solicitante-telefone").isDisabled(), false, "WhatsApp preferido permanece informado");
  await page.locator('input[name="contato_preferido"][value="email"]').check();
  assert.equal(await page.locator('[data-contact-field="whatsapp"]').isHidden(), true, "E-mail escolhido recolhe o WhatsApp");
  assert.equal(await page.locator("#solicitante-telefone").evaluate((el) => el.required), false, "WhatsApp não é obrigatório para resposta por e-mail");
  await page.locator('input[name="contato_preferido"][value="whatsapp"]').check();
  assert.equal(await page.locator("#equipamento").evaluate((el) => el.required), false, "Pessoas é opcional");
  assert.equal(await page.locator("#sintoma").evaluate((el) => el.required), false, "Contexto é opcional");

  await page.fill("#solicitante-email", "invalido");
  await page.locator("#solicitante-email").blur();
  assert.equal(await page.locator("#solicitante-email-error").isVisible(), true, "E-mail inválido mostra erro inline");
  assert.equal(await page.locator("#solicitante-email").getAttribute("aria-invalid"), "true");
  await page.fill("#solicitante-email", "teste@example.com");
  await page.locator("#solicitante-email").blur();
  assert.equal(await page.locator("#solicitante-email-error").isHidden(), true, "Erro inline some após correção");
  await page.locator('#pre-diagnostico-form button[type="submit"]').click();
  assert.equal(calls.length, 0, "Sem aceite de privacidade não pode enviar");
  assert.equal(await page.locator("#privacidade-error").isVisible(), true, "Aceite ausente mostra erro inline");
  assert.equal(await page.evaluate(() => window.__openedUrls.length), 0);

  await page.check('input[name="privacidade"]');
  await page.locator('#pre-diagnostico-form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector("#triage-status")?.textContent.includes("Protocolo #99"));
  assert((await page.locator("#triage-status").textContent()).includes("pedido comum (Pode esperar) recebe resposta humana em até 4 horas úteis"));
  assert.equal(calls.length, 1, "Funil único registra também quando a resposta preferida é WhatsApp");
  assert.equal(await page.evaluate(() => window.__openedUrls.length), 0, "WhatsApp não é obrigatório para concluir o pedido");
  const body = calls[0];
  assert.equal(body.action, "create");
  assert.equal(body.source, "form");
  assert.equal(body.email, "teste@example.com");
  assert.equal(body.phone, "(41) 99999-0000");
  assert.equal(body.customer_type, "Micro ou pequeno negócio");
  assert.equal(body.service_type, "Preciso de suporte ou conserto");
  assert.equal(body.company_website, "");
  assert.equal(body.privacy_accepted, true);
  assert(body.subject.includes("Pedido PROXITI: Escritório Teste"));
  assert(body.description.includes("Canal preferido de resposta: WhatsApp"));
  assert(body.description.includes("Segmento: Escritório profissional pequeno"));
  assert(body.description.includes("Pessoas que usam as contas: Não informado"));
  assert(body.description.includes("Problemas marcados na conferência rápida:"));
  assert(!body.description.includes("mini-mapa"));
  const whatsapp = await page.locator("#triage-whatsapp").getAttribute("href");
  assert(whatsapp.startsWith("https://wa.me/554188235598?text="));
  assert(decodeURIComponent(whatsapp).includes("Protocolo (chamado): #99"));
  assert(await page.evaluate(() => !!localStorage.getItem("proxiti_ticket_00000000-0000-4000-8000-000000000999")));

  assert.equal(await page.locator('input[name="contato_preferido"][value="email"]').isChecked(), true, "Após registrar, padrão volta para e-mail/protocolo");
  await page.locator('input[name="contato_preferido"][value="whatsapp"]').check();
  await page.fill("#solicitante-nome", "Pessoa de Teste");
  await page.fill("#empresa", "Escritório Teste");
  await page.fill("#solicitante-telefone", "(41) 99999-0000");
  await page.fill("#solicitante-email", "");
  await page.selectOption("#area", { label: "Preciso de suporte ou conserto" });
  assert.equal(await page.locator("#solicitante-email").evaluate((el) => el.required), false, "WhatsApp não exige e-mail");
  assert((await page.locator('#pre-diagnostico-form button[type="submit"]').textContent()).includes("Abrir WhatsApp com este resumo"));
  await page.check('input[name="privacidade"]');
  await page.locator('#pre-diagnostico-form button[type="submit"]').click();
  await page.waitForFunction(() => window.__openedUrls.length === 1);
  assert.equal(calls.length, 1, "WhatsApp sem e-mail não chama a Edge Function");
  assert(decodeURIComponent(await page.evaluate(() => window.__openedUrls[0])).includes("Referência local desta conversa:"));
  assert(decodeURIComponent(await page.evaluate(() => window.__openedUrls[0])).includes("(não é protocolo)"));
  assert((await page.locator("#triage-status").textContent()).includes("não é protocolo"));

  assert.equal(await page.locator("#contato #pre-diagnostico-form").count(), 1,
    "Formulário final permanece na seção de contato");
  assert.deepEqual(errors, []);
  console.log("PASS: Mapa→formulário, protocolo com e-mail e WhatsApp sem e-mail com referência local, sem criar dado real.");
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}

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
  await page.locator('[data-open-checkup]').first().click();
  await page.waitForFunction(() => document.querySelector("#checkup-modal")?.open === true);
  assert.equal(await page.locator("#checkup-modal #pre-diagnostico-form").count(), 1);

  await page.evaluate(() => {
    window.__openedUrls = [];
    window.open = (url) => { window.__openedUrls.push(String(url)); return {}; };
  });
  await page.locator('input[name="segmento"][value="Escritório profissional pequeno"]').check();
  await page.fill("#solicitante-nome", "Pessoa de Teste");
  await page.fill("#empresa", "Escritório Teste");
  await page.fill("#solicitante-telefone", "(41) 99999-0000");
  await page.selectOption("#area", { label: "Preciso de suporte ou conserto" });
  assert.equal(await page.locator("#solicitante-email").isDisabled(), true, "WhatsApp escolhido dispensa e-mail");
  assert.equal(await page.locator("#equipamento").evaluate((el) => el.required), false, "Pessoas é opcional");
  assert.equal(await page.locator("#sintoma").evaluate((el) => el.required), false, "Contexto é opcional");

  await page.locator('#pre-diagnostico-form button[type="submit"]').click();
  assert.equal(calls.length, 0, "Sem aceite de privacidade não pode enviar");
  assert.equal(await page.evaluate(() => window.__openedUrls.length), 0);

  await page.check('input[name="privacidade"]');
  await page.locator('#pre-diagnostico-form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector("#triage-status")?.textContent.includes("nenhum protocolo foi gerado"));
  assert.equal(calls.length, 0, "WhatsApp direto não chama a Edge Function nem inventa protocolo");
  const opened = await page.evaluate(() => window.__openedUrls[0]);
  assert(opened.startsWith("https://wa.me/554188235598?text="));
  assert(decodeURIComponent(opened).includes("Principal preocupação: Preciso de suporte ou conserto"));
  assert(decodeURIComponent(opened).includes("Pessoas que usam as contas: Não informado"));

  await page.locator('input[name="contato_preferido"][value="email"]').check();
  assert.equal(await page.locator("#solicitante-telefone").isDisabled(), true, "E-mail escolhido dispensa WhatsApp");
  await page.fill("#solicitante-email", "teste@example.com");
  await page.locator('#pre-diagnostico-form button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelector("#triage-status")?.textContent.includes("chamado #99"));
  assert((await page.locator("#triage-status").textContent()).includes("Retorno até o próximo dia útil"));
  assert.equal(calls.length, 1);
  const body = calls[0];
  assert.equal(body.action, "create");
  assert.equal(body.source, "form");
  assert.equal(body.email, "teste@example.com");
  assert.equal(body.phone, "");
  assert.equal(body.customer_type, "Micro ou pequeno negócio");
  assert.equal(body.service_type, "Preciso de suporte ou conserto");
  assert.equal(body.company_website, "");
  assert.equal(body.privacy_accepted, true);
  assert(body.subject.includes("Qualificação PROXITI: Escritório Teste"));
  assert(body.description.includes("Segmento: Escritório profissional pequeno"));
  assert(body.description.includes("Pessoas que usam as contas: Não informado"));
  assert(body.description.includes("Contexto:\nNão informado nesta etapa."));
  assert(!body.description.includes("mini-mapa"));
  const whatsapp = await page.locator("#triage-whatsapp").getAttribute("href");
  assert(whatsapp.startsWith("https://wa.me/554188235598?text="));
  assert(decodeURIComponent(whatsapp).includes("Protocolo (chamado): #99"));
  assert(await page.evaluate(() => !!localStorage.getItem("proxiti_ticket_00000000-0000-4000-8000-000000000999")));

  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelector("#checkup-modal")?.open === false && document.querySelector("#contato #pre-diagnostico-form"));
  assert.equal(await page.locator("#contato #pre-diagnostico-form").count(), 1,
    "Fechar o modal devolve o formulário real para a seção de contato");
  assert.deepEqual(errors, []);
  console.log("PASS: qualificação curta — WhatsApp direto sem protocolo inventado; e-mail com payload mockado e protocolo, sem criar dado real.");
} finally {
  await browser.close();
  await new Promise((done) => server.close(done));
}

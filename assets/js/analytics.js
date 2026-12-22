/* Contador de visitas próprio e agregado (etapa 8): sem serviço de
   terceiros, sem cookie, sem identificador, sem fingerprint.
   Envia apenas o caminho da página pública visitada para a função
   proxiti_pageview no Supabase da própria PROXITI, que soma +1 no
   total do dia daquela página. Nenhum dado pessoal vai no corpo:
   sem nome, sem e-mail, sem origem, sem navegador.
   Enquanto a função não for criada no servidor (pacote GPT da etapa 8),
   a chamada falha em silêncio e nada é registrado. Quem ativa o
   "não rastrear" (Do Not Track) do navegador não é contado. */
(() => {
  "use strict";
  const PAGES = ["/", "/servicos/", "/duvidas/", "/simulador/", "/atendimento/", "/cartao/"];
  try {
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
    if (window.top !== window.self) return; /* página embutida não conta de novo */
    const page = location.pathname.endsWith("/") ? location.pathname : location.pathname + "/";
    if (!PAGES.includes(page)) return;
    if (new URLSearchParams(location.search).get("embed") === "1") return;
    fetch("https://qbqfbrbbsvpftmtfhfab.supabase.co/rest/v1/rpc/proxiti_pageview", {
      method: "POST",
      keepalive: true,
      headers: {
        "content-type": "application/json",
        apikey: "sb_publishable_bq4mGZ7Ug2i82BrnxEQIJg_GhEQ59P_"
      },
      body: JSON.stringify({ p_page: page })
    }).catch(() => { /* contador ainda não ligado: silêncio, sem erro na tela */ });
  } catch { /* analytics nunca pode quebrar a página */ }
})();

(() => {
  "use strict";
  const form = document.querySelector("#pre-diagnostico-form");
  if (!form) return;
  const status = document.querySelector("#triage-status");
  const cfg = window.PROXITI_SUPPORT;
  const endpoint = cfg?.url + "/functions/v1/proxiti-support";
  const tell = (msg) => { if (status) status.textContent = msg; };
  const emailInput = form.querySelector("#solicitante-email");
  const phoneInput = form.querySelector("#solicitante-telefone");
  const submitButton = form.querySelector('button[type="submit"]');
  const preference = () => form.querySelector('input[name="contato_preferido"]:checked')?.value || "whatsapp";
  const areaSelect = form.querySelector("#area");
  if (areaSelect && new URLSearchParams(window.location.search).get("necessidade") === "suporte") {
    areaSelect.value = "Preciso de suporte ou conserto";
  }
  const syncContactPreference = () => {
    const chosen = preference();
    form.querySelectorAll("[data-contact-field]").forEach((field) => {
      const active = field.dataset.contactField === chosen;
      field.hidden = !active;
      field.querySelectorAll("input").forEach((input) => {
        input.disabled = !active;
        input.required = active;
        if (!active) input.setCustomValidity("");
      });
    });
    if (submitButton) submitButton.firstChild.textContent = chosen === "whatsapp" ? "Pedir qualificação gratuita pelo WhatsApp " : "Pedir qualificação gratuita por e-mail ";
  };
  form.querySelectorAll('input[name="contato_preferido"]').forEach((radio) => radio.addEventListener("change", syncContactPreference));
  syncContactPreference();

  function storage() {
    for (const getStorage of [() => window.localStorage, () => window.sessionStorage]) {
      try {
        const item = getStorage();
        item.setItem("__proxiti_storage_check", "1");
        item.removeItem("__proxiti_storage_check");
        return item;
      } catch { /* tenta armazenamento de sessão */ }
    }
    return null;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    syncContactPreference();
    const chosenContact = preference();
    if (chosenContact === "whatsapp" && phoneInput) {
      const digits = phoneInput.value.replace(/\D/g, "");
      phoneInput.setCustomValidity(digits.length >= 10 && digits.length <= 13 ? "" : "Informe um WhatsApp válido com DDD.");
    }
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const send = submitButton;
    if (data.get("company_website")) return;
    const segmento = String(data.get("segmento") || "Outro pequeno negócio");
    const empresa = String(data.get("empresa") || "Empresa não informada").trim();
    const area = String(data.get("area") || "Continuidade digital");
    const pessoas = String(data.get("pessoas") || "Não informado");
    const contexto = String(data.get("sintoma") || "").trim();
    if (chosenContact === "whatsapp") {
      const message = [
        "Olá, PROXITI. Quero pedir a qualificação gratuita.",
        "Nome: " + String(data.get("nome") || "").trim(),
        "Empresa: " + empresa,
        "Segmento: " + segmento,
        "Pessoas que usam as contas: " + pessoas,
        "Principal preocupação: " + area,
        contexto ? "Contexto: " + contexto : "",
        "Não estou enviando senha nem dado sensível."
      ].filter(Boolean).join("\n");
      const url = "https://wa.me/554188235598?text=" + encodeURIComponent(message);
      const opened = window.open(url, "_blank", "noopener,noreferrer");
      tell(opened
        ? "Abrimos o WhatsApp com o resumo da qualificação. Confira e confirme o envio na conversa; nenhum protocolo foi gerado nesta etapa. Retorno até o próximo dia útil."
        : "O navegador bloqueou a abertura do WhatsApp. Use o link abaixo para enviar o resumo; nenhum protocolo foi gerado nesta etapa. Retorno até o próximo dia útil.");
      let whatsappLink = form.querySelector("#triage-whatsapp");
      if (!whatsappLink) {
        whatsappLink = document.createElement("a");
        whatsappLink.id = "triage-whatsapp";
        whatsappLink.className = "button button-secondary";
        whatsappLink.target = "_blank";
        whatsappLink.rel = "noopener noreferrer";
        whatsappLink.textContent = "Abrir resumo no WhatsApp";
        status.after(whatsappLink);
      }
      whatsappLink.href = url;
      return;
    }
    const stash = storage();
    if (!cfg?.url || !cfg?.publishableKey) {
      tell("Sistema temporariamente indisponível. Chame no WhatsApp (41) 8823-5598.");
      return;
    }
    const body = {
      action: "create",
      source: "form",
      name: String(data.get("nome") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phone: String(data.get("telefone") || "").trim(),
      company_website: String(data.get("company_website") || ""),
      customer_type: "Micro ou pequeno negócio",
      service_type: area,
      impact: "",
      subject: "Qualificação PROXITI: " + empresa + " — " + segmento,
      description:
        "Pedido: qualificação gratuita (continuidade, suporte ou conserto)\n" +
        "Segmento: " + segmento + "\n" +
        "Empresa: " + empresa + "\n" +
        "Pessoas que usam as contas: " + pessoas + "\n" +
        "Principal preocupação: " + area + "\n\n" +
        "Contexto:\n" + (contexto || "Não informado nesta etapa."),
      privacy_accepted: data.get("privacidade") === "on"
    };
    send.disabled = true;
    tell("Registrando sua qualificação com segurança…");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
          apikey: cfg.publishableKey
        },
        body: JSON.stringify(body)
      });
      const responseText = await response.text();
      let result = null;
      try { result = JSON.parse(responseText); } catch { /* erro tratado abaixo */ }
      if (!response.ok) throw new Error(result?.error || "Serviço indisponível (HTTP " + response.status + ").");
      if (!result?.id || !result?.access_token) throw new Error(result?.error || "Resposta inválida ao registrar a qualificação.");
      if (stash) {
        try { stash.setItem("proxiti_ticket_" + result.id, JSON.stringify({ token: result.access_token, savedAt: Date.now() })); }
        catch { /* registro remoto não falha por armazenamento local */ }
      }
      tell("Qualificação registrada. Protocolo: chamado #" + result.reference +
        " — guarde esse número. Retorno até o próximo dia útil, dizendo se sua empresa encaixa antes de qualquer proposta. Ainda não enviamos confirmação nem aviso por e-mail. Nunca pedimos sua senha. Para agilizar, continue no WhatsApp citando o protocolo:");
      const message = [
        "Olá! Pedi a qualificação gratuita da PROXITI.",
        "Empresa: " + empresa,
        "Segmento: " + segmento,
        "Responsável: " + String(data.get("nome") || ""),
        "Pessoas: " + pessoas,
        "Principal preocupação: " + area,
        "Protocolo (chamado): #" + String(result.reference || "")
      ].join("\n");
      let whatsappLink = form.querySelector("#triage-whatsapp");
      if (!whatsappLink) {
        whatsappLink = document.createElement("a");
        whatsappLink.id = "triage-whatsapp";
        whatsappLink.className = "button button-secondary";
        whatsappLink.target = "_blank";
        whatsappLink.rel = "noopener noreferrer";
        whatsappLink.textContent = "Continuar no WhatsApp";
        status.after(whatsappLink);
      }
      whatsappLink.href = "https://wa.me/554188235598?text=" + encodeURIComponent(message);
      form.reset();
      const firstSegment = form.querySelector('input[name="segmento"]');
      if (firstSegment) firstSegment.checked = true;
      const whatsappPreference = form.querySelector('input[name="contato_preferido"][value="whatsapp"]');
      if (whatsappPreference) whatsappPreference.checked = true;
      syncContactPreference();
    } catch (error) {
      tell((error.message || "Falha de conexão.") + " Se necessário, chame no WhatsApp (41) 8823-5598.");
    } finally {
      send.disabled = false;
    }
  });
})();

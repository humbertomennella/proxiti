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
  const preference = () => form.querySelector('input[name="contato_preferido"]:checked')?.value || "email";
  const areaSelect = form.querySelector("#area");
  const errorFor = (input) => input?.id ? form.querySelector("#" + input.id + "-error") : form.querySelector("#privacidade-error");
  const setError = (input, message = "") => {
    const error = errorFor(input);
    if (error) { error.textContent = message; error.hidden = !message; }
    if (input) {
      input.setCustomValidity(message);
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    return !message;
  };
  const validateField = (input) => {
    if (!input || input.disabled) return true;
    const value = String(input.value || "").trim();
    if (input.type === "checkbox") return setError(input, input.checked ? "" : "Confirme a Política de Privacidade para registrar o pedido.");
    if (input.required && !value) return setError(input, "Preencha este campo para continuar.");
    if (input.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return setError(input, "Informe um e-mail válido, como voce@empresa.com.br.");
    if (input.id === "solicitante-telefone" && value) {
      const digits = value.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 13) return setError(input, "Informe um WhatsApp válido com DDD.");
    }
    if (input.minLength > 0 && value.length < input.minLength) return setError(input, "Informe pelo menos " + input.minLength + " caracteres.");
    return setError(input, "");
  };
  const validatedFields = [...form.querySelectorAll("#solicitante-nome,#empresa,#area,#solicitante-email,#solicitante-telefone,input[name=\"privacidade\"]")];
  validatedFields.forEach((input) => {
    input.addEventListener("blur", () => validateField(input));
    input.addEventListener("input", () => { if (input.getAttribute("aria-invalid") === "true") validateField(input); });
    input.addEventListener("change", () => validateField(input));
  });
  const applyDoorNeed = (need) => {
    if (!areaSelect) return;
    if (need === "suporte") areaSelect.value = "Preciso de suporte ou conserto";
    if (need === "consultoria") areaSelect.value = "Quero organizar tudo";
  };
  applyDoorNeed(new URLSearchParams(window.location.search).get("necessidade"));
  document.querySelectorAll("[data-door]").forEach((door) => {
    door.addEventListener("click", () => applyDoorNeed(door.dataset.door));
  });
  const syncContactPreference = () => {
    const chosen = preference();
    const whatsappField = form.querySelector('[data-contact-field="whatsapp"]');
    const emailField = form.querySelector('[data-contact-field="email"]');
    if (whatsappField) whatsappField.hidden = chosen !== "whatsapp";
    if (emailField) emailField.hidden = false;
    if (phoneInput) {
      phoneInput.disabled = chosen !== "whatsapp";
      phoneInput.required = chosen === "whatsapp";
      if (!phoneInput.required) setError(phoneInput, "");
    }
    if (emailInput) {
      emailInput.disabled = false;
      emailInput.required = chosen === "email";
      if (!emailInput.required && !emailInput.value.trim()) setError(emailInput, "");
    }
    const optional = form.querySelector("[data-email-optional]");
    if (optional) optional.hidden = chosen !== "whatsapp";
    if (submitButton) {
      const hasEmail = Boolean(emailInput?.value.trim());
      submitButton.firstChild.textContent = chosen === "whatsapp" && !hasEmail
        ? "Abrir WhatsApp com este resumo "
        : "Registrar pedido e gerar protocolo ";
    }
  };
  form.querySelectorAll('input[name="contato_preferido"]').forEach((radio) => radio.addEventListener("change", syncContactPreference));
  emailInput?.addEventListener("input", syncContactPreference);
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
    const invalid = validatedFields.filter((input) => !validateField(input));
    if (invalid.length) {
      tell("Confira os campos destacados antes de registrar o pedido.");
      invalid[0].focus();
      return;
    }
    const data = new FormData(form);
    const send = submitButton;
    if (data.get("company_website")) return;
    const segmento = String(data.get("segmento") || "Outro pequeno negócio");
    const empresa = String(data.get("empresa") || "Empresa não informada").trim();
    const area = String(data.get("area") || "Quero organizar tudo");
    const pessoas = String(data.get("pessoas") || "Não informado");
    const contexto = String(data.get("sintoma") || "").trim();
    const stash = storage();
    const email = String(data.get("email") || "").trim();
    if (chosenContact === "whatsapp" && !email) {
      const reference = "PX-" + new Date().toISOString().slice(0, 10).replaceAll("-", "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      const message = [
        "Olá! Quero falar com a PROXITI sobre a minha empresa.",
        "Referência local desta conversa: " + reference + " (não é protocolo)",
        "Empresa: " + empresa,
        "Segmento: " + segmento,
        "Responsável: " + String(data.get("nome") || ""),
        "Pessoas: " + pessoas,
        "Principal preocupação: " + area,
        "Contexto: " + (contexto || "Não informado nesta etapa.")
      ].join("\n");
      tell("Abrindo o WhatsApp com este resumo. Referência local " + reference + " — não é protocolo. Urgência segue Agora/Hoje; pedido comum (Pode esperar) recebe resposta humana em até 4 horas úteis, de segunda a sexta, das 9h às 18h.");
      window.open("https://wa.me/554188235598?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
      return;
    }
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
      subject: "Pedido PROXITI: " + empresa + " — " + segmento,
      description:
        "Pedido gratuito (organização, suporte ou conserto)\n" +
        "Canal preferido de resposta: " + (chosenContact === "whatsapp" ? "WhatsApp" : "E-mail") + "\n" +
        "Segmento: " + segmento + "\n" +
        "Empresa: " + empresa + "\n" +
        "Pessoas que usam as contas: " + pessoas + "\n" +
        "Principal preocupação: " + area + "\n\n" +
        "Contexto:\n" + (contexto || "Não informado nesta etapa."),
      privacy_accepted: data.get("privacidade") === "on"
    };
    send.disabled = true;
    tell("Registrando seu pedido com segurança…");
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
      if (!result?.id || !result?.access_token) throw new Error(result?.error || "Resposta inválida ao registrar o pedido.");
      if (stash) {
        try { stash.setItem("proxiti_ticket_" + result.id, JSON.stringify({ token: result.access_token, savedAt: Date.now() })); }
        catch { /* registro remoto não falha por armazenamento local */ }
      }
      tell((chosenContact === "whatsapp" ? "Pedido registrado antes do WhatsApp. " : "Pedido registrado. ") + "Protocolo #" + result.reference +
        " — guarde esse número. Urgência segue Agora/Hoje; pedido comum (Pode esperar) recebe resposta humana em até 4 horas úteis, de segunda a sexta, das 9h às 18h, pelo canal escolhido. Nunca pedimos sua senha.");
      const message = [
        "Olá! Registrei um pedido na PROXITI.",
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
        whatsappLink.textContent = "Abrir WhatsApp citando o protocolo";
        status.after(whatsappLink);
      }
      whatsappLink.href = "https://wa.me/554188235598?text=" + encodeURIComponent(message);
      form.reset();
      const mapSummary = document.querySelector("#map-context-summary");
      if (mapSummary) mapSummary.hidden = true;
      validatedFields.forEach((input) => setError(input, ""));
      const emailPreference = form.querySelector('input[name="contato_preferido"][value="email"]');
      if (emailPreference) emailPreference.checked = true;
      const areaField = form.querySelector("#area-field");
      if (areaField) areaField.hidden = false;
      syncContactPreference();
      applyDoorNeed(new URLSearchParams(window.location.search).get("necessidade"));
    } catch (error) {
      tell((error.message || "Falha de conexão.") + " Se necessário, chame no WhatsApp (41) 8823-5598.");
    } finally {
      send.disabled = false;
    }
  });
})();

/* Conferência rápida de organização — interação progressiva, sem rede nem coleta.
   Base do Claude gratuito, auditada e corrigida para a home PROXITI. */
(() => {
  "use strict";

  const root = document.querySelector("[data-px-map]");
  if (!root) return;

  const panels = [...root.querySelectorAll(".px-map-scenario[id]")];
  const choices = [...root.querySelectorAll(".px-map-choice")];
  const status = root.querySelector(".px-map-status");
  const qualification = root.querySelector(".px-map-qualification");
  if (!panels.length) return;

  const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const idFrom = (link) => (link.getAttribute("href") || "").replace(/^#/, "");
  const panelById = (id) => panels.find((panel) => panel.id === id) || null;
  const titleOf = (panel) => panel.querySelector(".px-map-scenario-title")?.textContent.trim() || "Cenário";
  let current = null;
  let lastHashHandled = "";

  root.classList.add("is-enhanced");

  function announce(panel) {
    if (!status) return;
    status.textContent = "";
    window.setTimeout(() => {
      status.textContent = `Cenário exibido: ${titleOf(panel)}.`;
    }, 30);
  }

  function show(panel, { announceChange = false } = {}) {
    if (!panel) return false;
    const changed = panel !== current;
    panels.forEach((item) => {
      item.hidden = item !== panel;
    });
    choices.forEach((choice) => {
      if (idFrom(choice) === panel.id) choice.setAttribute("aria-current", "true");
      else choice.removeAttribute("aria-current");
    });
    current = panel;
    if (changed && announceChange) announce(panel);
    return changed;
  }

  function remember(id) {
    try {
      history.replaceState(history.state, "", `#${id}`);
      lastHashHandled = `#${id}`;
    } catch {
      /* A interação continua mesmo se o navegador bloquear replaceState. */
    }
  }

  function reveal(element, { focus = false } = {}) {
    if (!element) return;
    if (focus) element.focus({ preventScroll: true });
    const header = document.querySelector(".site-header");
    const offset = (header?.getBoundingClientRect().height || 0) + 18;
    const top = window.scrollY + element.getBoundingClientRect().top - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion() ? "auto" : "smooth" });
  }

  function activate(panel, { focusPanel = false, updateHash = true } = {}) {
    if (!show(panel, { announceChange: true })) {
      if (focusPanel) reveal(panel, { focus: true });
      return;
    }
    if (updateHash) remember(panel.id);
    reveal(panel, { focus: focusPanel });
  }

  root.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.(".px-map-choice, .px-map-prev, .px-map-next");
    if (!link || !root.contains(link)) return;

    const id = idFrom(link);
    const panel = panelById(id);
    if (panel) {
      event.preventDefault();
      event.stopPropagation();
      activate(panel, { focusPanel: !link.classList.contains("px-map-choice") });
      return;
    }

    if (qualification && id === qualification.id) {
      event.preventDefault();
      event.stopPropagation();
      remember(qualification.id);
      reveal(qualification, { focus: true });
      return;
    }

    if (id === "px-map" || id === "mapa-vivo") {
      event.preventDefault();
      event.stopPropagation();
      const choice = choices.find((item) => current && idFrom(item) === current.id) || choices[0];
      if (choice) reveal(choice, { focus: true });
    }
  }, true);

  window.addEventListener("hashchange", () => {
    if (location.hash === lastHashHandled) return;
    const panel = panelById(location.hash.slice(1));
    if (panel) {
      show(panel, { announceChange: true });
      reveal(panel);
    }
  });

  const initial = panelById(location.hash.slice(1)) || panels[0];
  show(initial);
  if (panelById(location.hash.slice(1))) {
    lastHashHandled = location.hash;
    window.requestAnimationFrame(() => reveal(initial));
  }
})();

/* Resumo local por sintomas: nenhum dado é enviado ou salvo.
   A cópia para o formulário só acontece no clique explícito. */
(() => {
  "use strict";
  const form = document.querySelector("[data-px-map-symptoms]");
  if (!form) return;
  const boxes = [...form.querySelectorAll('input[name="px-symptom"]')];
  const modes = [...form.querySelectorAll('input[name="px-map-mode"]')];
  const title = form.querySelector("[data-px-map-result-title]");
  const text = form.querySelector("[data-px-map-result-text]");
  const effort = form.querySelector("[data-px-map-effort]");
  const list = form.querySelector("[data-px-map-result-list]");
  const note = form.querySelector("[data-px-map-result-note]");
  const ctas = [...document.querySelectorAll("[data-px-map-result-cta]")];
  const summary = document.querySelector("#map-context-summary");
  const summaryList = document.querySelector("#map-context-list");
  const mainConcern = document.querySelector("#map-main-concern");
  const areaField = document.querySelector("#area-field");
  const editArea = document.querySelector("#map-edit-area");
  const area = document.querySelector("#area");
  const context = document.querySelector("#sintoma");
  const optionalDetails = context?.closest("details");
  let copiedToForm = false;

  function selectedSymptoms() {
    const mode = modes.find((item) => item.checked)?.value || "agora";
    const key = mode === "risco" ? "priorityRisco" : "priorityAgora";
    return {
      mode,
      selected: boxes.filter((box) => box.checked)
        .sort((a, b) => Number(a.dataset[key]) - Number(b.dataset[key]))
    };
  }

  function clearCopiedContext() {
    if (summary) summary.hidden = true;
    if (mainConcern) mainConcern.textContent = "";
    if (areaField) areaField.hidden = false;
    if (summaryList) summaryList.replaceChildren();
    if (context?.dataset.pxMapGenerated === "true") {
      context.value = "";
      delete context.dataset.pxMapGenerated;
    }
    copiedToForm = false;
  }

  function syncCopiedContext(selected) {
    if (!copiedToForm) return;
    if (!selected.length) {
      clearCopiedContext();
      return;
    }
    if (area && selected[0].dataset.area) area.value = selected[0].dataset.area;
    if (mainConcern) mainConcern.textContent = selected[0].dataset.area || selected[0].dataset.title;
    if (areaField) areaField.hidden = true;
    if (summary && summaryList) {
      summaryList.replaceChildren(...selected.map((box) => {
        const item = document.createElement("li");
        item.textContent = `${box.dataset.title} — ${box.dataset.severity}`;
        return item;
      }));
      summary.hidden = false;
    }
    if (context && (!context.value.trim() || context.dataset.pxMapGenerated === "true")) {
      context.value = "Problemas marcados na conferência rápida: " +
        selected.map((box, index) => `${index + 1}. ${box.dataset.title}`).join("; ") + ".";
      context.dataset.pxMapGenerated = "true";
      if (optionalDetails) optionalDetails.open = true;
    }
  }

  function update() {
    const { mode, selected } = selectedSymptoms();
    if (!selected.length) {
      title.textContent = "Marque um sintoma para ver o primeiro passo.";
      text.textContent = "Nenhuma informação sai desta página.";
      if (effort) { effort.hidden = true; effort.textContent = ""; }
      if (list) { list.hidden = true; list.replaceChildren(); }
      if (note) note.hidden = true;
      ctas.forEach((item) => item.removeAttribute("data-px-area"));
      clearCopiedContext();
      return;
    }
    const first = selected[0];
    title.textContent = "Primeira prioridade · " + first.dataset.title;
    text.textContent = first.dataset.action;
    if (effort) {
      effort.textContent = first.dataset.effort || "";
      effort.hidden = !first.dataset.effort;
    }
    if (list) {
      list.replaceChildren(...selected.slice(1).map((box) => {
        const item = document.createElement("li");
        const strong = document.createElement("strong");
        strong.textContent = box.dataset.title;
        const span = document.createElement("span");
        span.textContent = ` — ${box.dataset.severity}. ${box.dataset.action}`;
        item.append(strong, span);
        return item;
      }));
      list.hidden = selected.length < 2;
    }
    if (note) {
      note.textContent = mode === "risco"
        ? "Ordem por perda potencial: canal, saída, backup, vencimentos e arquivos antes do conserto pontual."
        : "Ordem por impacto imediato: primeiro o que travou; depois os riscos que podem repetir o problema.";
      note.hidden = false;
    }
    ctas.forEach((item) => { item.dataset.pxArea = first.dataset.area; });
    syncCopiedContext(selected);
  }

  boxes.forEach((box) => box.addEventListener("change", update));
  modes.forEach((mode) => mode.addEventListener("change", update));
  ctas.forEach((item) => item.addEventListener("click", () => {
    const { selected } = selectedSymptoms();
    copiedToForm = selected.length > 0;
    syncCopiedContext(selected);
    if (area && item.dataset.pxArea) area.value = item.dataset.pxArea;
    window.setTimeout(() => document.querySelector("#solicitante-nome")?.focus({ preventScroll: true }), 450);
  }));
  editArea?.addEventListener("click", () => {
    if (areaField) areaField.hidden = false;
    area?.focus();
  });
  update();
})();

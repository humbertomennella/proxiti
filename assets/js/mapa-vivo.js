/* Mapa Vivo da Continuidade — interação progressiva, sem rede nem coleta.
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

/* Resumo local por sintomas: nenhum dado é enviado ou salvo. */
(() => {
  "use strict";
  const form = document.querySelector("[data-px-map-symptoms]");
  if (!form) return;
  const boxes = [...form.querySelectorAll('input[name="px-symptom"]')];
  const title = form.querySelector("[data-px-map-result-title]");
  const text = form.querySelector("[data-px-map-result-text]");
  const cta = form.querySelector("[data-px-map-result-cta]");
  const area = document.querySelector("#area");

  function update() {
    const selected = boxes.filter((box) => box.checked)
      .sort((a, b) => Number(a.dataset.priority) - Number(b.dataset.priority));
    if (!selected.length) {
      title.textContent = "Marque um sintoma para ver o primeiro passo.";
      text.textContent = "Nenhuma informação sai desta página.";
      if (cta) cta.removeAttribute("data-px-area");
      return;
    }
    const first = selected[0];
    const others = selected.length - 1;
    title.textContent = first.dataset.title;
    text.textContent = first.dataset.action + (others ? ` Depois, tratamos ${others} ${others === 1 ? "outro ponto marcado" : "outros pontos marcados"} na ordem de risco.` : "");
    if (cta) cta.dataset.pxArea = first.dataset.area;
    if (area && first.dataset.area) area.value = first.dataset.area;
  }

  boxes.forEach((box) => box.addEventListener("change", update));
  cta?.addEventListener("click", () => {
    if (area && cta.dataset.pxArea) area.value = cta.dataset.pxArea;
  });
  update();
})();

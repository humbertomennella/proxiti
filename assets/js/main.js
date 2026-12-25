(() => {
  "use strict";
  const root = document.documentElement;
  const header = document.querySelector(".site-header");
  const themeButton = document.querySelector(".theme-toggle");
  const menuButton = document.querySelector(".menu-button");
  const mobilePanel = document.querySelector(".mobile-panel");
  const mainContent = document.querySelector("main");
  const footer = document.querySelector("footer");
  const year = document.querySelector("#year");
  root.classList.remove("no-js");

  const applyTheme = (theme) => {
    const next = theme === "dark" ? "dark" : "light";
    root.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "dark" ? "#092A2F" : "#F6F0E4");
    themeButton?.setAttribute("aria-label", next === "dark" ? "Ativar tema claro" : "Ativar tema escuro");
  };
  let savedTheme = null;
  try { savedTheme = localStorage.getItem("proxiti-theme-v5"); } catch {}
  applyTheme(savedTheme === "dark" || savedTheme === "light" ? savedTheme : "light");
  themeButton?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("proxiti-theme-v5", next); } catch {}
  });

  const setInert = (value) => {
    if (mainContent) mainContent.inert = value;
    if (footer) footer.inert = value;
  };
  const closeMenu = ({ returnFocus = false } = {}) => {
    if (!mobilePanel || !menuButton) return;
    const wasOpen = menuButton.getAttribute("aria-expanded") === "true";
    mobilePanel.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Abrir menu");
    document.body.classList.remove("menu-open");
    setInert(false);
    if (returnFocus && wasOpen) menuButton.focus();
  };
  const openMenu = () => {
    if (!mobilePanel || !menuButton) return;
    mobilePanel.hidden = false;
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Fechar menu");
    document.body.classList.add("menu-open");
    setInert(true);
    mobilePanel.querySelector("a[href]")?.focus();
  };
  menuButton?.addEventListener("click", () => {
    menuButton.getAttribute("aria-expanded") === "true" ? closeMenu({ returnFocus: true }) : openMenu();
  });
  document.querySelectorAll(".mobile-nav a, .mobile-panel .button").forEach((link) => {
    link.addEventListener("click", () => closeMenu());
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton?.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      closeMenu({ returnFocus: true });
    }
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 1080) closeMenu(); });

  const floatingChat = document.querySelector(".floating-chat");
  const chatQuietZones = ["#mapa-vivo", "#precos", "#suporte-tecnico", "#amostra-diagnostico", "#como-a-proxiti-conduz", "#contato"]
    .map((selector) => document.querySelector(selector))
    .filter(Boolean);
  let chatQuiet = false;
  const updateHeader = () => {
    header?.classList.toggle("scrolled", window.scrollY > 12);
    floatingChat?.classList.toggle("is-visible", window.scrollY > 520 && !chatQuiet);
    floatingChat?.classList.toggle("is-compact", window.scrollY > 900);
  };
  if (floatingChat && "IntersectionObserver" in window && chatQuietZones.length) {
    const quietObserver = new IntersectionObserver((entries) => {
      chatQuiet = entries.some((entry) => entry.isIntersecting) ||
        chatQuietZones.some((zone) => {
          const rect = zone.getBoundingClientRect();
          return rect.top < window.innerHeight * 0.82 && rect.bottom > window.innerHeight * 0.18;
        });
      updateHeader();
    }, { rootMargin: "-18% 0px -18% 0px", threshold: 0.01 });
    chatQuietZones.forEach((zone) => quietObserver.observe(zone));
  }
  document.addEventListener("focusin", (event) => {
    if (event.target.closest?.("#mapa-vivo, #precos, #suporte-tecnico, #amostra-diagnostico, #como-a-proxiti-conduz, #contato, #checkup-modal")) {
      chatQuiet = true;
      updateHeader();
    }
  });
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const currentPath = window.location.pathname.replace(/index\.html$/, "");
  document.querySelectorAll(".desktop-nav a, .mobile-nav a").forEach((link) => {
    const url = new URL(link.href, window.location.href);
    const linkPath = url.pathname.replace(/index\.html$/, "");
    const isCurrent = linkPath === currentPath && (!url.hash || url.hash === window.location.hash);
    link.classList.toggle("active", isCurrent);
    if (isCurrent) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const alignHashTarget = (target, behavior = "auto") => {
    if (!target) return;
    const headerHeight = header?.getBoundingClientRect().height || 0;
    const top = window.scrollY + target.getBoundingClientRect().top - headerHeight - 18;
    window.scrollTo({ top: Math.max(0, top), behavior });
    updateHeader();
  };
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (link.hasAttribute("data-open-checkup") || link.hasAttribute("data-open-chat")) return;
      const id = link.getAttribute("href").slice(1);
      const target = id && document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      alignHashTarget(target, reducedMotion ? "auto" : "smooth");
      history.replaceState(null, "", `#${id}`);
    });
  });

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });
    document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
  }

  // FAQ: cada resposta abre e fecha de forma independente e previsível.

  let hashAlignmentActive = Boolean(window.location.hash);
  const stopHashAlignment = () => { hashAlignmentActive = false; };
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach((eventName) => {
    window.addEventListener(eventName, stopHashAlignment, { passive: true, once: true });
  });
  const alignCurrentHash = () => {
    if (!hashAlignmentActive || !window.location.hash) return;
    alignHashTarget(document.getElementById(window.location.hash.slice(1)));
  };
  if (hashAlignmentActive) {
    window.requestAnimationFrame(alignCurrentHash);
    window.addEventListener("load", alignCurrentHash, { once: true });
    document.fonts?.ready.then(alignCurrentHash).catch(() => {});
    window.setTimeout(alignCurrentHash, 350);
    window.setTimeout(alignCurrentHash, 1000);
    window.setTimeout(stopHashAlignment, 1400);
  }
  window.addEventListener("hashchange", () => {
    hashAlignmentActive = true;
    window.requestAnimationFrame(alignCurrentHash);
    window.setTimeout(alignCurrentHash, 350);
    window.setTimeout(stopHashAlignment, 900);
  });

  // Públicos da home: abas acessíveis, sem esconder os três nomes.
  document.querySelectorAll("[data-audience-tabs]").forEach((group) => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
    const select = (index, focus = false) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
        if (panels[i]) panels[i].hidden = !active;
      });
      if (focus) tabs[index]?.focus();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => select(index));
      tab.addEventListener("keydown", (event) => {
        let next = null;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        if (next !== null) { event.preventDefault(); select(next, true); }
      });
    });
  });
  if (year) year.textContent = new Date().getFullYear();
})();

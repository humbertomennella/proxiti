/**
 * efeitos-ia.js — Efeitos futuristas leves (PROXITI)
 * -------------------------------------------------
 * Complementa assets/js/agente-demo.js com três efeitos, todos
 * opcionais: o demo funciona por completo sem este arquivo.
 *
 *  1. Contadores animados — elementos [data-contador-exemplo="N"] contam
 *     de 0 até N quando entram na tela. Os números são SEMPRE de exemplo
 *     e rotulados como tal no HTML; nunca inventar resultado real.
 *  2. Efeito de digitação — elementos .efeito-digitacao com
 *     [data-texto-digitacao] têm o texto digitado caractere a caractere
 *     quando entram na tela (uma única vez).
 *  3. Revelação suave — elementos .efeito-reveal ganham
 *     .efeito-reveal--visivel ao entrar na tela.
 *
 * Regras:
 *  - JavaScript puro, sem dependências, sem requisições de rede.
 *  - IntersectionObserver com fallback imediato (navegador sem suporte
 *    aplica o estado final na hora).
 *  - prefers-reduced-motion: reduce → tudo vai direto ao estado final,
 *    sem animação e sem espera.
 *  - Cada efeito roda uma única vez por elemento.
 */
(function () {
  'use strict';

  function movimentoReduzido() {
    return window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ------------------------------------------------------------------ */
  /* 1. Contadores animados (números de exemplo)                        */
  /* ------------------------------------------------------------------ */

  function animarContador(el) {
    var alvo = parseInt(el.getAttribute('data-contador-exemplo'), 10);
    var sufixo = el.getAttribute('data-contador-sufixo') || '';
    if (isNaN(alvo)) return;
    if (movimentoReduzido()) {
      el.textContent = alvo + sufixo;
      return;
    }
    var duracao = 900;
    var inicio = null;
    function passo(tempo) {
      if (inicio === null) inicio = tempo;
      var progresso = Math.min((tempo - inicio) / duracao, 1);
      /* easeOutCubic: rápido no começo, suave no fim. */
      var eased = 1 - Math.pow(1 - progresso, 3);
      el.textContent = Math.round(alvo * eased) + sufixo;
      if (progresso < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  }

  /* ------------------------------------------------------------------ */
  /* 2. Efeito de digitação                                             */
  /* ------------------------------------------------------------------ */

  function digitar(el) {
    var texto = el.getAttribute('data-texto-digitacao') || el.textContent;
    if (!texto) return;
    if (movimentoReduzido()) {
      el.textContent = texto;
      el.classList.add('efeito-digitacao--pronto');
      return;
    }
    el.textContent = '';
    var i = 0;
    var intervalo = setInterval(function () {
      i += 1;
      el.textContent = texto.slice(0, i);
      if (i >= texto.length) {
        clearInterval(intervalo);
        el.classList.add('efeito-digitacao--pronto');
      }
    }, 18);
  }

  /* ------------------------------------------------------------------ */
  /* 3. Revelação suave                                                 */
  /* ------------------------------------------------------------------ */

  function revelar(el) {
    el.classList.add('efeito-reveal--visivel');
  }

  /* ------------------------------------------------------------------ */
  /* Observação: cada efeito dispara uma vez, ao entrar na tela.        */
  /* ------------------------------------------------------------------ */

  function observar(seletor, acao) {
    var elementos = document.querySelectorAll(seletor);
    if (!elementos.length) return;
    if (!('IntersectionObserver' in window) || movimentoReduzido()) {
      for (var i = 0; i < elementos.length; i++) acao(elementos[i]);
      return;
    }
    var observer = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          acao(entrada.target);
          observer.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.2 });
    for (var j = 0; j < elementos.length; j++) observer.observe(elementos[j]);
  }

  function iniciar() {
    observar('[data-contador-exemplo]', animarContador);
    observar('.efeito-digitacao[data-texto-digitacao]', digitar);
    observar('.efeito-reveal', revelar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();

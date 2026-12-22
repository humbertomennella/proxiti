/* Calculadora do simulador (etapa 8): aritmética no próprio navegador,
   com os números do visitante. Nada é enviado, nada pede contato e
   nenhum resultado vira promessa de economia: a conta mostra quanto o
   tempo perdido custa pelos números informados; quanto disso some
   depende do que for corrigido. */
(() => {
  "use strict";
  const form = document.getElementById("simulador-calculadora");
  if (!form) return;
  const hours = document.getElementById("simulador-horas");
  const cost = document.getElementById("simulador-custo-hora");
  const people = document.getElementById("simulador-pessoas");
  const result = document.getElementById("simulador-resultado");
  const whats = document.getElementById("simulador-whatsapp");
  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

  /* Aceita "2,5" e "2.5": quem digita no celular não briga com a vírgula. */
  const parse = (input) => {
    const value = Number(String(input.value || "").trim().replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(value) && value > 0 ? value : 0;
  };

  function calculate() {
    const h = parse(hours), c = parse(cost), p = parse(people) || 1;
    if (!h || !c) {
      result.hidden = true;
      result.replaceChildren();
      return;
    }
    const weekly = h * c * p;
    const monthly = (weekly * 52) / 12;
    const yearly = weekly * 52;
    const line = (label, value) => {
      const row = document.createElement("div");
      row.className = "simulador-resultado-linha";
      const name = document.createElement("span");
      name.textContent = label;
      const amount = document.createElement("strong");
      amount.textContent = brl.format(value);
      row.append(name, amount);
      return row;
    };
    const compare = document.createElement("p");
    compare.className = "simulador-comparacao";
    compare.textContent =
      "Para comparar, sem promessa de economia: o Raio-X Digital Guiado custa R$ 149 uma única vez " +
      "e o Acompanhamento Mensal, R$ 249/mês. Pelos seus números, o tempo perdido custa " +
      brl.format(monthly) + " por mês — isso não significa que esse valor será economizado, " +
      "e sim que é esse o tamanho do problema que a triagem gratuita vai mapear." +
      (monthly < 249
        ? " Sendo direto: com esse número, o acompanhamento mensal pode não se pagar; a triagem gratuita diz se vale a pena ou não."
        : "");
    result.replaceChildren(
      line("Custo por semana", weekly),
      line("Custo por mês", monthly),
      line("Custo por ano", yearly),
      compare
    );
    result.hidden = false;
    if (whats) {
      const text = "Olá, fiz a conta no simulador da PROXITI: perco cerca de " +
        String(hours.value).trim() + "h por semana e, pelos meus números, isso custa " +
        brl.format(monthly) + " por mês. Quero a triagem gratuita.";
      whats.href = "https://wa.me/554188235598?text=" + encodeURIComponent(text);
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    calculate();
    if (result.hidden) (parse(hours) ? cost : hours).focus();
    else result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  for (const input of [hours, cost, people]) input.addEventListener("input", calculate);
})();

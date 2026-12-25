/**
 * futuro.js — Interações da camada visual V5 "Futuro" (PROXITI)
 * --------------------------------------------------------------
 * Complementa assets/css/futuro.css com seis interações, todas
 * opcionais e sem nenhuma requisição de rede:
 *
 *  1. Barra de progresso de rolagem (fina, gradiente, no topo).
 *  2. Carrossel de exemplos no celular (dormente desde 2026-12-07.5:
 *     a seção #exemplos saiu do site; a função retorna sem nada
 *     quando não encontra a grade).
 *  3. Brilho que segue o mouse nos cards (só com ponteiro fino e
 *     sem movimento reduzido): preenche --gx/--gy usados pelo CSS.
 *  4. Assistente flutuante (respostas prontas com os dados do site —
 *     NÃO é uma inteligência artificial): acompanha a navegação, reage à
 *     seção que o visitante está vendo, sugere o próximo passo e
 *     responde perguntas com os dados REAIS publicados no site
 *     (serviços, preços, contato). Nunca inventa preço,
 *     endereço, convênio ou política — transfere para o WhatsApp.
 *  5. Parallax sutil do hero: a grade do hero desliza devagar com a
 *     rolagem (só com ponteiro fino e sem movimento reduzido).
 *  6. Seletor Empresa/Casa (V5.1): marca o card selecionado para
 *     navegadores sem suporte a :has() — o formulário não muda.
 *
 * Regras:
 *  - JavaScript puro, sem dependências.
 *  - prefers-reduced-motion: reduce → barra vai direto ao estado
 *    final sem animação, carrossel rola sem suavização, brilho some.
 *  - A assistente e o demo respondem só com os dados publicados no
 *    site. Se este arquivo falhar, o site continua inteiro — só
 *    perde os efeitos.
 */
(function () {
  'use strict';

  function movimentoReduzido() {
    return window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function ponteiroFino() {
    return window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches;
  }

  /* ------------------------------------------------------------------ */
  /* 1. Barra de progresso de rolagem                                    */
  /* ------------------------------------------------------------------ */

  function iniciarProgresso() {
    var barra = document.createElement('div');
    barra.className = 'futuro-progress';
    barra.setAttribute('aria-hidden', 'true');
    document.body.appendChild(barra);

    var agendado = false;
    function atualizar() {
      agendado = false;
      var altura = document.documentElement.scrollHeight - window.innerHeight;
      var progresso = altura > 0 ? (window.scrollY / altura) * 100 : 0;
      barra.style.width = progresso + '%';
    }
    function agendar() {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(atualizar);
    }
    atualizar();
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
  }

  /* ------------------------------------------------------------------ */
  /* 2. Carrossel de exemplos (só no celular)                            */
  /* ------------------------------------------------------------------ */

  function iniciarCarrosselExemplos() {
    var grade = document.querySelector('#exemplos .profile-grid');
    if (!grade) return;
    var cards = grade.querySelectorAll('.profile-card');
    if (cards.length < 2) return;

    grade.classList.add('futuro-carrossel');

    var controles = document.createElement('div');
    controles.className = 'futuro-carrossel-controles';

    var status = document.createElement('span');
    status.className = 'futuro-carrossel-status';
    status.setAttribute('aria-live', 'polite');

    var botoes = document.createElement('div');
    botoes.className = 'futuro-carrossel-botoes';

    var anterior = document.createElement('button');
    anterior.type = 'button';
    anterior.className = 'futuro-carrossel-btn';
    anterior.setAttribute('aria-label', 'Ver exemplo anterior');
    anterior.textContent = '←';

    var proximo = document.createElement('button');
    proximo.type = 'button';
    proximo.className = 'futuro-carrossel-btn';
    proximo.setAttribute('aria-label', 'Ver próximo exemplo');
    proximo.textContent = '→';

    botoes.appendChild(anterior);
    botoes.appendChild(proximo);
    controles.appendChild(status);
    controles.appendChild(botoes);
    grade.insertAdjacentElement('afterend', controles);

    var reduzido = movimentoReduzido();

    function passo() {
      var card = cards[0];
      if (!card) return 0;
      var estilo = window.getComputedStyle(grade);
      var gap = parseFloat(estilo.columnGap || estilo.gap || '14') || 14;
      return card.getBoundingClientRect().width + gap;
    }

    function indiceAtual() {
      var p = passo();
      if (!p) return 0;
      var i = Math.round(grade.scrollLeft / p);
      return Math.max(0, Math.min(cards.length - 1, i));
    }

    function sincronizar() {
      var i = indiceAtual();
      status.textContent = 'Exemplo ' + (i + 1) + ' de ' + cards.length;
      anterior.disabled = i === 0;
      proximo.disabled = i === cards.length - 1;
    }

    function rolarPara(indice) {
      var alvo = Math.max(0, Math.min(cards.length - 1, indice));
      grade.scrollTo({
        left: alvo * passo(),
        behavior: reduzido ? 'auto' : 'smooth'
      });
    }

    anterior.addEventListener('click', function () { rolarPara(indiceAtual() - 1); });
    proximo.addEventListener('click', function () { rolarPara(indiceAtual() + 1); });

    var tempo = null;
    grade.addEventListener('scroll', function () {
      if (tempo) window.clearTimeout(tempo);
      tempo = window.setTimeout(sincronizar, 80);
    }, { passive: true });

    window.addEventListener('resize', sincronizar);
    sincronizar();
  }

  /* ------------------------------------------------------------------ */
  /* 3. Brilho que segue o mouse nos cards                               */
  /* ------------------------------------------------------------------ */

  function iniciarBrilho() {
    if (!ponteiroFino() || movimentoReduzido()) return;
    var seletores = '.service-panel, .profile-card, .why-card, .entry-card, ' +
      '.catalog-card, .kit-tool-card, .partner-step, .partner-benefit, ' +
      '.careers-area, .service-detail, .preview-card, .receive-card';
    var cards = document.querySelectorAll(seletores);
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        card.classList.add('futuro-brilho');
        card.addEventListener('pointermove', function (evento) {
          var caixa = card.getBoundingClientRect();
          card.style.setProperty('--gx', (evento.clientX - caixa.left) + 'px');
          card.style.setProperty('--gy', (evento.clientY - caixa.top) + 'px');
        }, { passive: true });
      })(cards[i]);
    }
  }

  /* ------------------------------------------------------------------ */
  /* 4. Assistente flutuante (respostas prontas — não é IA)              */
  /* ------------------------------------------------------------------ */

  /* REGRA DURA: o assistente só responde com dados publicados no site.
     Preço, prazo, endereço, convênio e política que não estiverem aqui
     ele NÃO inventa — transfere para o WhatsApp. */
  var IA_WHATSAPP = 'https://wa.me/554188235598?text=' +
    encodeURIComponent('Olá, vim pelo site da PROXITI e quero conversar.');

  var IA_SAUDACAO =
    'Oi, eu sou a assistente da PROXITI — um atendimento automático com ' +
    'respostas prontas do site, não uma inteligência artificial. Pergunta ' +
    'direto, sem jargão — e sem vergonha: senha "123456" eu já vi, não vou ' +
    'julgar. O que você quer organizar?';

  var IA_TRANSFERENCIA =
    'Isso eu não sei responder com segurança — e prefiro não inventar. ' +
    'Chama a gente no WhatsApp que uma pessoa responde: ';

  var IA_BASE = [
    {
      chaves: ['preco', 'preços', 'precos', 'quanto custa', 'qual o valor', 'valor', 'custa quanto', 'tabela'],
      resposta: 'Preço publicado, sem surpresa: triagem gratuita assíncrona, com mini-mapa ' +
        'em até 2 dias úteis; Raio-X Digital Guiado por R$ 149 (empresa até 3 computadores, 50/50); ' +
        'Acompanhamento Mensal por R$ 249/mês (até 5 computadores, vencimento como combinar); ' +
        'Casa Organizada por R$ 99, pagamento único. ' +
        'Você executa com guia; ninguém entra no seu computador.'
    },
    {
      chaves: ['pagamento', 'pix', 'como pago', 'pagar', 'boleto', 'cartão', 'cartao'],
      resposta: 'Depois que você aceita a proposta no portal, as instruções de pagamento ' +
        'aparecem no chamado. Raio-X: 50% para começar e 50% só na entrega do relatório — ' +
        'se o relatório atrasar, ou se a PROXITI não conseguir executar o combinado, devolvemos o que foi pago. ' +
        'Antes de pagar, proposta simples por escrito no portal, com escopo, preço e prazo. ' +
        'Nota fiscal e CNPJ são pendência declarada: se nota é requisito para você, diga antes do aceite. ' +
        'A chave Pix é enviada pelo WhatsApp após o aceite, não fica publicada no site. ' +
        'Você paga, declara no portal ' +
        'e o Humberto confere no banco dele: não há cobrança nem confirmação automática.'
    },
    {
      chaves: ['demo', 'demonstracao', 'demonstração', 'testar o agente'],
      resposta: 'A demonstração fica na página inicial, depois dos pacotes, e em /atendimento/, por último: é roteirizada, ' +
        'com a Clínica Sorriso fictícia. Não é o agente real — é para ver a ideia funcionando.'
    },
    {
      chaves: ['agente', 'piloto', 'ia', 'inteligencia artificial', 'automacao', 'automação', 'fluxo'],
      resposta: 'O agente de IA no WhatsApp é um piloto em construção — sem preço, sem prazo ' +
        'e sem venda por enquanto. Hoje existe só a demonstração roteirizada na página ' +
        'inicial, depois dos pacotes, com uma clínica fictícia. Quer acompanhar? Entra na lista de interesse pelo WhatsApp.'
    },
    {
      chaves: ['acompanhamento', 'mensalidade', 'mensal', 'monitoramento', 'backup', 'ti gerenciada', 'suporte'],
      resposta: 'Não é TI gerenciada nem monitoramento contínuo: é acompanhamento mensal guiado ' +
        'por R$ 249/mês, até 5 computadores. Conferência mensal de backup por evidência, revisão de ' +
        'acessos, lembretes de vencimento, relatório de 1 página e suporte por mensagem com ' +
        'resposta humana pelo nível do caso — Pode esperar em até 4 horas úteis, de segunda a sexta, das 9h às 18h. Ninguém entra no seu computador.'
    },
    {
      chaves: ['triagem', 'diagnostico', 'diagnóstico', 'gratis', 'grátis', 'avaliacao', 'avaliação', 'comecar', 'começar', 'inicio', 'início'],
      resposta: 'Começa pela triagem gratuita assíncrona: questionário guiado, sem ligação ' +
        'obrigatória e sem ninguém entrar no seu computador. Você recebe um mini-mapa de 1 página ' +
        'em até 2 dias úteis, com os 3 riscos principais e o que corrigir primeiro. Fazemos até ' +
        '3 triagens gratuitas por semana. Chame no WhatsApp, o canal principal, ou registre pelo formulário no fim da página — a confirmação mostra o protocolo na tela.'
    },
    {
      chaves: ['teste', '7 dias', 'testar', 'experimentar'],
      resposta: 'O teste de 7 dias ainda não existe como oferta pronta — faz parte do plano do piloto ' +
        'de IA, que está em construção e nunca foi executado. O que existe hoje é a triagem ' +
        'gratuita assíncrona e a demonstração roteirizada no site.'
    },
    {
      chaves: ['prazo', 'quanto tempo', 'demora', 'quando fica pronto'],
      resposta: 'Prazos assíncronos, em dias úteis: mini-mapa da triagem em até 2 dias úteis; ' +
        'relatório do Raio-X em até 3 dias úteis após as evidências completas; no acompanhamento ' +
        'mensal, resposta por mensagem pelo nível do caso — Pode esperar em até 4 horas úteis, de segunda a sexta, das 9h às 18h. O piloto de IA não tem prazo: ' +
        'está em construção.'
    },
    {
      chaves: ['casa', 'residencial', 'domestico', 'doméstico', 'wifi', 'wi-fi', 'computador lento', 'fotos'],
      resposta: 'Em casa é o Casa Organizada: R$ 99, pacote único e sem mensalidade. Checklist ' +
        'guiado e relatório curto para backup de fotos e documentos, senhas e 2FA, proteção contra ' +
        'golpes, teste simples de Wi-Fi e atualizações, com sprint guiado de 7 dias por mensagem. ' +
        'Ninguém entra no seu computador e nunca pedimos sua senha.'
    },
    {
      chaves: ['clinica', 'clínica', 'odontologia', 'dentista'],
      resposta: 'Para clínica odontológica, a PROXITI organiza com guia: backup conferido por evidência, ' +
        'acessos organizados e atualizações em dia, com relatório assinado pelo Humberto.'
    },
    {
      chaves: ['contabilidade', 'contador', 'contabil', 'certidao', 'certidão'],
      resposta: 'A PROXITI não tem nicho contábil: atende micro e pequenas empresas em geral com ' +
        'organização digital guiada — backup conferido por evidência, acessos organizados e ' +
        'relatório assinado. Você executa com guia e ninguém entra no seu computador.'
    },
    {
      chaves: ['minimercado', 'mercado', 'mercadinho', 'pdv', 'estoque'],
      resposta: 'Para minimercado, a PROXITI organiza com guia: backup dos dados conferido por evidência e ' +
        'acessos organizados. PDV parado é urgência e fica fora, com indicação de técnico local.'
    },
    {
      chaves: ['advocacia', 'advogado', 'advogada', 'escritorio de advocacia', 'juridico'],
      resposta: 'Para advocacia, a PROXITI organiza com guia: arquivos, backup conferido e acessos ' +
        'controlados, com plano priorizado por escrito.'
    },
    {
      chaves: ['imobiliaria', 'imobiliária', 'corretor', 'corretora', 'imovel', 'imóvel', 'visita'],
      resposta: 'Para imobiliária e corretor, a PROXITI organiza com guia: acessos, arquivos e backup ' +
        'conferido por evidência.'
    },
    {
      chaves: ['salao', 'salão', 'estetica', 'estética', 'beleza', 'barbearia', 'manicure'],
      resposta: 'Para salão e estética, a PROXITI organiza com guia: backup da agenda conferido, senhas e ' +
        '2FA organizados.'
    },
    {
      chaves: ['restaurante', 'lanchonete', 'pizzaria', 'bar', 'reserva de mesa'],
      resposta: 'Para restaurante, a PROXITI organiza com guia: backup e acessos organizados e teste simples ' +
        'de Wi-Fi guiado.'
    },
    {
      chaves: ['escola', 'creche', 'curso', 'aluno', 'pais', 'professor'],
      resposta: 'Para escola e creche, a PROXITI organiza com guia: backup dos registros conferido e acessos ' +
        'organizados por função.'
    },
    {
      chaves: ['oficina', 'mecanica', 'mecânica', 'carro', 'conserto'],
      resposta: 'Para oficina, a PROXITI organiza com guia: backup dos registros conferido e inventário ' +
        'simples de equipamentos e contas críticas.'
    },
    {
      chaves: ['e-commerce', 'ecommerce', 'loja virtual', 'loja online', 'venda online'],
      resposta: 'Para e-commerce de bairro, a PROXITI organiza com guia: backup dos pedidos conferido, acessos ' +
        'organizados e atualizações em dia.'
    },
    {
      chaves: ['segmento', 'segmentos', 'meu segmento', 'para quem', 'quais empresas', 'nicho'],
      resposta: 'A PROXITI atende micro e pequenas empresas em geral — clínicas, advocacia, ' +
        'imobiliárias, minimercados, salões, restaurantes, escolas, oficinas e e-commerce de bairro, ' +
        'entre outras — com organização digital guiada. Se o seu segmento não está aqui e você depende ' +
        'de computador e dados todo dia, a triagem gratuita serve para você também.'
    },
    {
      chaves: ['simulador', 'simular', 'economia', 'payback', 'calcular', 'conta'],
      resposta: 'Tem um simulador que calcula quanto o tempo perdido custa por mês, com os seus números — ' +
        'sem prometer economia. Ele fica ligado na seção de preços da página inicial.'
    },
    {
      chaves: ['contato', 'telefone', 'whatsapp', 'ligar', 'email', 'e-mail', 'instagram', 'falar', 'humano', 'pessoa', 'atendente de verdade'],
      resposta: 'Canal principal: WhatsApp (41) 8823-5598. O formulário registra o pedido com protocolo e o chat é apoio. E-mail real hoje: contato.proxiti@gmail.com (ainda não há caixa no domínio). ' +
        'Instagram: @proxi_ti. O atendimento é assíncrono, em dias úteis — sem resposta imediata prometida.'
    },
    {
      chaves: ['horario', 'horário', 'funciona', 'abre', 'fecha', 'aberto', 'atendimento'],
      resposta: 'O atendimento é assíncrono, em dias úteis e sem promessa imediata: mini-mapa da ' +
        'triagem em até 2 dias úteis e, no acompanhamento mensal, confirmação humana pelo nível do caso — Pode esperar em até 4 horas úteis, de segunda a sexta, das 9h às 18h. ' +
        'Atendimento 24h, todos os dias, com confirmação humana pelo nível do caso. WhatsApp: (41) 8823-5598.'
    },
    {
      chaves: ['quem', 'proxiti', 'empresa', 'voce', 'você', 'sobre'],
      resposta: 'A PROXITI é organização digital guiada em Curitiba, para pequenas empresas e para ' +
        'casa: você executa com guia, a gente confere e assina o relatório. O responsável é o ' +
        'Humberto Mennella Fernandes Coelho, sozinho; a IA ajuda no bastidor, declarada. ' +
        'Ninguém entra no seu computador e nunca pedimos sua senha.'
    },
    {
      chaves: ['duvida', 'dúvida', 'faq', 'pergunta'],
      resposta: 'Tem uma página só de dúvidas frequentes, com as respostas sobre pacotes guiados, ' +
        'formato, preços, prazos e pagamento — o piloto, em construção, fica por último. Se a sua dúvida não estiver lá, pergunta aqui ou chama no WhatsApp.'
    },
    {
      chaves: ['seguranca', 'segurança', 'golpe', 'senha', 'antivirus', 'antivírus'],
      resposta: 'Segurança entra no checklist guiado: antivírus e atualizações conferidos por ' +
        'evidência, senhas e autenticação em duas etapas orientadas passo a passo — sem você enviar ' +
        'senha para a gente — e orientação prática contra golpes. Em casa, isso entra no Casa Organizada.'
    }
  ];

  /* Sugestões por seção — a assistente reage ao que o visitante está vendo. */
  var IA_SECOES = {
    inicio: {
      rotulo: 'Início',
      dica: 'Resumo: você executa com guia, a gente confere e assina o relatório.',
      sugestoes: ['Quanto custa?', 'Quero a triagem grátis', 'O que é o piloto de IA?']
    },
    ia: {
      rotulo: 'Serviços',
      dica: 'Estes são os 3 pacotes guiados da PROXITI. Qual deles parece o seu tamanho?',
      sugestoes: ['Quanto custa o acompanhamento?', 'O que inclui o Raio-X?', 'O que é o piloto de IA?']
    },
    segmentos: {
      rotulo: 'Segmentos',
      dica: 'Micro e pequenas empresas em geral. O formato guiado é o mesmo para todos.',
      sugestoes: ['E para advocacia?', 'E para salão?', 'Meu segmento não está aqui']
    },
    'em-casa': {
      rotulo: 'PROXITI em casa',
      dica: 'Em casa é o Casa Organizada: R$ 99, pacote único, com sprint guiado de 7 dias.',
      sugestoes: ['Como funciona em casa?', 'Como funciona o backup?', 'Quanto custa em casa?']
    },
    precos: {
      rotulo: 'Preços',
      dica: 'Preço publicado antes da conversa, com escopo e prazo.',
      sugestoes: ['Quanto custa tudo?', 'Como funciona o simulador?', 'O que inclui o acompanhamento?']
    },
    contato: {
      rotulo: 'Contato',
      dica: 'Canal principal: WhatsApp. O formulário registra a triagem com protocolo; mini-mapa em até 2 dias úteis.',
      sugestoes: ['Como começo?', 'Qual o telefone?', 'Quanto tempo demora?']
    }
  };

  /* Contexto por página (fora da home não há seções #inicio/#ia/...). */
  var IA_PAGINAS = {
    '/servicos/': {
      rotulo: 'Serviços',
      dica: 'Aqui estão os pacotes guiados da PROXITI, com preço e prazo publicados.',
      sugestoes: ['Quanto custa o acompanhamento?', 'O que inclui o Raio-X?', 'O que é o piloto de IA?']
    },
    '/atendimento/': {
      rotulo: 'Atendimento',
      dica: 'Canal principal: WhatsApp. O formulário e o portal registram o chamado; o chat é apoio.',
      sugestoes: ['Como abro um chamado?', 'Qual o telefone?', 'Quero ver a demonstração']
    },
    '/simulador/': {
      rotulo: 'Simulador',
      dica: 'O simulador mostra quanto o tempo perdido custa por mês, com os seus números — sem prometer economia.',
      sugestoes: ['Quanto custa tudo?', 'Quero a triagem grátis', 'O que é o piloto de IA?']
    },
    '/duvidas/': {
      rotulo: 'Dúvidas',
      dica: 'Estas são as dúvidas frequentes. Se a sua não estiver aqui, pergunta — ou chama no WhatsApp.',
      sugestoes: ['Atendem em casa?', 'Preciso assinar contrato?', 'O que é o piloto de IA?']
    }
  };

  var IA_CONTEXTO_PADRAO = {
    dica: 'Você está navegando no site da PROXITI — pergunta sobre serviços, preços ou atendimento.',
    sugestoes: ['Quanto custa?', 'Qual o telefone?', 'O que é o piloto de IA?']
  };

  function normalizarIA(texto) {
    return (texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function responderIA(textoOriginal) {
    var texto = normalizarIA(textoOriginal);
    if (!texto) return null;
    var melhor = null;
    var melhorPontos = 0;
    IA_BASE.forEach(function (item) {
      var pontos = 0;
      item.chaves.forEach(function (chave) {
        if (texto.indexOf(normalizarIA(chave)) !== -1) pontos += chave.length;
      });
      if (pontos > melhorPontos) { melhorPontos = pontos; melhor = item; }
    });
    if (melhor) return melhor.resposta;
    return null;
  }

  function iniciarAssistente() {
    var reduzido = movimentoReduzido();

    /* Botão flutuante. */
    var botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'ia-proxiti-botao';
    botao.setAttribute('aria-label', 'Abrir assistente PROXITI');
    botao.setAttribute('aria-expanded', 'false');
    botao.innerHTML =
      '<span class="ia-proxiti-botao-avatar" aria-hidden="true">P</span>' +
      '<span class="ia-proxiti-botao-texto"><small>Assistente PROXITI</small>Pergunte aqui</span>' +
      '<span class="ia-proxiti-botao-ponto" aria-hidden="true"></span>';
    document.body.appendChild(botao);

    /* Painel de conversa — <div>, não <section>: o teste de UI conta
       exatamente 6 <section> na home e não pode ganhar nenhuma. */
    var painel = document.createElement('div');
    painel.className = 'ia-proxiti-painel';
    painel.setAttribute('role', 'dialog');
    painel.setAttribute('aria-label', 'Assistente PROXITI');
    painel.hidden = true;
    painel.innerHTML =
      '<header class="ia-proxiti-cabecalho">' +
        '<span class="ia-proxiti-botao-avatar" aria-hidden="true">P</span>' +
        '<span class="ia-proxiti-cabecalho-texto"><strong>Assistente PROXITI</strong>' +
        '<span>respostas prontas do site</span></span>' +
        '<button type="button" class="ia-proxiti-fechar" aria-label="Fechar assistente">×</button>' +
      '</header>' +
      '<p class="ia-proxiti-contexto"></p>' +
      '<div class="ia-proxiti-mensagens" role="log" aria-live="polite" aria-label="Conversa com a assistente"></div>' +
      '<div class="ia-proxiti-sugestoes" aria-label="Perguntas prontas"></div>' +
      '<form class="ia-proxiti-form" aria-label="Escrever pergunta para a assistente">' +
        '<input class="ia-proxiti-campo" type="text" maxlength="200" autocomplete="off" ' +
          'placeholder="Pergunte sobre serviços e preços…" aria-label="Sua pergunta">' +
        '<button class="ia-proxiti-enviar" type="submit">Enviar</button>' +
      '</form>';
    document.body.appendChild(painel);

    var contextoEl = painel.querySelector('.ia-proxiti-contexto');
    var mensagensEl = painel.querySelector('.ia-proxiti-mensagens');
    var sugestoesEl = painel.querySelector('.ia-proxiti-sugestoes');
    var form = painel.querySelector('.ia-proxiti-form');
    var campo = painel.querySelector('.ia-proxiti-campo');
    var fecharBtn = painel.querySelector('.ia-proxiti-fechar');
    var toast = null;
    var toastTimer = null;
    var secoesVistas = {};
    var secaoAtual = 'inicio';
    var aberto = false;
    var saudacaoMostrada = false;
    var processando = false;

    function rolarMensagens() {
      mensagensEl.scrollTop = mensagensEl.scrollHeight;
    }

    function adicionarMensagem(texto, quem, comLink) {
      var bolha = document.createElement('div');
      bolha.className = 'ia-proxiti-msg ia-proxiti-msg--' + quem;
      if (comLink) {
        bolha.textContent = texto;
        var link = document.createElement('a');
        link.href = IA_WHATSAPP;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Falar no WhatsApp ↗';
        bolha.appendChild(document.createTextNode(' '));
        bolha.appendChild(link);
      } else {
        bolha.textContent = texto;
      }
      mensagensEl.appendChild(bolha);
      rolarMensagens();
      return bolha;
    }

    function mostrarSugestoes(lista) {
      sugestoesEl.innerHTML = '';
      lista.forEach(function (texto) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ia-proxiti-sugestao';
        btn.textContent = texto;
        btn.addEventListener('click', function () { enviar(texto); });
        sugestoesEl.appendChild(btn);
      });
    }

    function aplicarSecao(id) {
      var info = IA_SECOES[id];
      if (!info) return;
      secaoAtual = id;
      contextoEl.textContent = 'Você está em ' + info.rotulo + ' — ' + info.dica;
      mostrarSugestoes(info.sugestoes);
    }

    /* V5.1: o balão acompanha a seção — antes ele congelava na primeira
       seção vista ("Serviços") e ficava parado na tela. Agora ele atualiza
       o texto quando a seção muda e some sozinho depois de 7s. */
    function mostrarToast() {
      if (aberto) return;
      var info = IA_SECOES[secaoAtual];
      if (!info || secaoAtual === 'inicio') return;
      if (toast) {
        toast.querySelector('strong').textContent = 'Assistente PROXITI · ' + info.rotulo;
        toast.querySelector('span').textContent = info.dica;
      } else {
        toast = document.createElement('div');
        toast.className = 'ia-proxiti-toast';
        toast.setAttribute('role', 'button');
        toast.setAttribute('tabindex', '0');
        var titulo = document.createElement('strong');
        titulo.textContent = 'Assistente PROXITI · ' + info.rotulo;
        var texto = document.createElement('span');
        texto.textContent = info.dica;
        toast.appendChild(titulo);
        toast.appendChild(texto);
        toast.addEventListener('click', abrir);
        toast.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); }
        });
        document.body.appendChild(toast);
      }
      secoesVistas[secaoAtual] = true;
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(removerToast, 7000);
    }

    function removerToast() {
      if (toastTimer) { window.clearTimeout(toastTimer); toastTimer = null; }
      if (toast) { toast.remove(); toast = null; }
    }

    function abrir() {
      removerToast();
      painel.hidden = false;
      aberto = true;
      botao.setAttribute('aria-expanded', 'true');
      if (!saudacaoMostrada) {
        saudacaoMostrada = true;
        adicionarMensagem(IA_SAUDACAO, 'ia');
      }
      aplicarSecao(secaoAtual);
      campo.focus();
    }

    function fechar() {
      painel.hidden = true;
      aberto = false;
      botao.setAttribute('aria-expanded', 'false');
      botao.focus();
    }

    function enviar(textoUsuario) {
      var texto = (textoUsuario || '').trim();
      if (!texto || processando) return;
      if (campo.value) campo.value = '';
      adicionarMensagem(texto, 'usuario');
      processando = true;

      var atraso = reduzido ? 0 : 550 + Math.random() * 450;
      function responderAgora() {
        var resposta = responderIA(texto);
        if (resposta) {
          adicionarMensagem(resposta, 'ia');
        } else {
          adicionarMensagem(IA_TRANSFERENCIA, 'ia', true);
        }
        processando = false;
        campo.focus();
      }
      if (atraso === 0) {
        responderAgora();
        return;
      }
      var digitando = document.createElement('div');
      digitando.className = 'ia-proxiti-msg ia-proxiti-msg--ia ia-proxiti-digitando';
      digitando.setAttribute('aria-label', 'A assistente está digitando…');
      digitando.innerHTML = '<i></i><i></i><i></i>';
      mensagensEl.appendChild(digitando);
      rolarMensagens();
      setTimeout(function () {
        digitando.remove();
        responderAgora();
      }, atraso);
    }

    botao.addEventListener('click', function () {
      if (aberto) fechar(); else abrir();
    });
    fecharBtn.addEventListener('click', fechar);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      enviar(campo.value);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && aberto) fechar();
    });

    /* A IA reage à seção que o visitante está vendo (só na home há
       seções com os ids do mapa). Nas demais páginas, o contexto vem
       do caminho da página. */
    var caminho = window.location.pathname || '/';
    var paginaInfo = IA_PAGINAS[caminho];
    if (paginaInfo) {
      contextoEl.textContent = 'Você está em ' + paginaInfo.rotulo + ' — ' + paginaInfo.dica;
      mostrarSugestoes(paginaInfo.sugestoes);
    } else if (caminho === '/' || caminho === '/index.html') {
      aplicarSecao('inicio');
      if ('IntersectionObserver' in window) {
        var observador = new IntersectionObserver(function (entradas) {
          entradas.forEach(function (entrada) {
            if (!entrada.isIntersecting) return;
            var id = entrada.target.id;
            if (IA_SECOES[id] && id !== secaoAtual) {
              aplicarSecao(id);
              if (!aberto) {
                setTimeout(mostrarToast, 900);
              }
            }
          });
        }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
        document.querySelectorAll('main section[id]').forEach(function (secao) {
          observador.observe(secao);
        });
      }
    } else {
      contextoEl.textContent = IA_CONTEXTO_PADRAO.dica;
      mostrarSugestoes(IA_CONTEXTO_PADRAO.sugestoes);
    }
  }

  /* ------------------------------------------------------------------ */
  /* 5. Parallax sutil do hero (só com ponteiro fino, sem redução)       */
  /* ------------------------------------------------------------------ */

  function iniciarParallax() {
    if (movimentoReduzido() || !ponteiroFino()) return;
    var hero = document.querySelector('.hero, .page-hero');
    if (!hero) return;
    var agendado = false;
    function atualizar() {
      agendado = false;
      var caixa = hero.getBoundingClientRect();
      if (caixa.bottom < 0 || caixa.top > window.innerHeight) return;
      var deslocamento = Math.max(0, -caixa.top) * 0.12;
      hero.style.setProperty('--hero-y', deslocamento.toFixed(1) + 'px');
    }
    function agendar() {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(atualizar);
    }
    atualizar();
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
  }

  /* ------------------------------------------------------------------ */
  /* 6. Seletor Empresa/Casa — fallback sem :has() (V5.1)               */
  /* ------------------------------------------------------------------ */

  /* Marca o card selecionado com a mesma classe que o CSS usa, para
     navegadores sem suporte a :has(). O comportamento do formulário
     (site-requests.js) não muda. */
  function iniciarPublico() {
    var form = document.querySelector('#pre-diagnostico-form');
    if (!form) return;
    var opcoes = form.querySelectorAll('.publico-opcao input[name="publico"]');
    if (!opcoes.length) return;
    var sincronizar = function () {
      opcoes.forEach(function (radio) {
        var rotulo = radio.closest('.publico-opcao');
        if (rotulo) rotulo.classList.toggle('publico-opcao--ativo', radio.checked);
      });
    };
    opcoes.forEach(function (radio) { radio.addEventListener('change', sincronizar); });
    sincronizar();
  }

  /* ------------------------------------------------------------------ */
  /* Início                                                              */
  /* ------------------------------------------------------------------ */

  function iniciar() {
    iniciarProgresso();
    iniciarCarrosselExemplos();
    iniciarBrilho();
    /* Lote 1B (2026-12-22): um canal flutuante no máximo. O assistente
       de respostas prontas competia com o chat real da home e o balão
       cobria texto — não é mais injetado. O canal flutuante que fica
       é o chat com a PROXITI; nas demais páginas, contato pelo
       cabeçalho/rodapé e pela página de atendimento. */
    iniciarParallax();
    iniciarPublico();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();

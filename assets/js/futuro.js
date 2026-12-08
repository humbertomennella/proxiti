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
    'julgar. O que você quer resolver?';

  var IA_TRANSFERENCIA =
    'Isso eu não sei responder com segurança — e prefiro não inventar. ' +
    'Chama a gente no WhatsApp que uma pessoa responde: ';

  var IA_BASE = [
    {
      chaves: ['preco', 'preços', 'precos', 'quanto custa', 'qual o valor', 'valor', 'custa quanto', 'tabela'],
      resposta: 'Preço publicado, sem surpresa: diagnóstico gratuito de 20 minutos; ' +
        'TI gerenciada (suporte, monitoramento e backup) a partir de R$ 500/mês; ' +
        'atendimento em casa com orçamento sob medida, após avaliação gratuita. ' +
        'O piloto de IA e automação não tem preço — está em construção e não está à venda. ' +
        'O valor final do seu caso é confirmado na proposta, válida por 7 dias.'
    },
    {
      chaves: ['demo', 'demonstracao', 'demonstração', 'testar o agente'],
      resposta: 'A demonstração fica no topo da página inicial e em /atendimento/: é roteirizada, ' +
        'com a Clínica Sorriso fictícia. Não é o agente real — é para ver a ideia funcionando.'
    },
    {
      chaves: ['agente', 'piloto', 'ia', 'inteligencia artificial', 'automacao', 'automação', 'fluxo'],
      resposta: 'O agente de IA no WhatsApp e as automações ainda estão em construção como piloto — ' +
        'não há preço, prazo nem venda por enquanto, e nenhum teste de 7 dias foi executado. ' +
        'O que existe hoje é uma demonstração roteirizada no topo da página inicial, com uma ' +
        'clínica fictícia. Quer acompanhar? Entra na lista de interesse pelo WhatsApp.'
    },
    {
      chaves: ['ti gerenciada', 'suporte', 'base', 'mensalidade', 'monitoramento', 'backup'],
      resposta: 'A TI gerenciada é suporte, monitoramento e backup a partir de R$ 500/mês. É o que ' +
        'mantém tudo funcionando: suporte remoto e presencial, redes e Wi-Fi, backup com ' +
        'recuperação testada e segurança preventiva.'
    },
    {
      chaves: ['diagnostico', 'diagnóstico', 'gratis', 'grátis', 'avaliacao', 'avaliação', '20 min', '20min', 'comecar', 'começar', 'inicio', 'início'],
      resposta: 'Começa pelo diagnóstico gratuito de 20 minutos: você conta o que está travando, ' +
        'a gente avalia e diz o que resolver primeiro — e quanto custa, antes de qualquer execução. ' +
        'Depois vem a proposta com escopo e preço, válida por 7 dias. ' +
        'É só preencher o formulário no fim da página.'
    },
    {
      chaves: ['teste', '7 dias', 'testar', 'experimentar'],
      resposta: 'O teste de 7 dias ainda não existe como oferta pronta — faz parte do plano do piloto ' +
        'de IA, que está em construção e nunca foi executado. O que existe hoje é o diagnóstico ' +
        'gratuito de 20 minutos e a demonstração roteirizada no site.'
    },
    {
      chaves: ['prazo', 'quanto tempo', 'demora', 'quando fica pronto'],
      resposta: 'Para suporte de TI, o início é combinado caso a caso, depois do diagnóstico — não há ' +
        'prazo padrão publicado. O piloto de IA e automação não tem prazo: está em construção.'
    },
    {
      chaves: ['casa', 'residencial', 'domestico', 'doméstico', 'wifi', 'wi-fi', 'computador lento', 'fotos'],
      resposta: 'Em casa a PROXITI atende com o mesmo cuidado, sem contrato de empresa: computador e ' +
        'Wi-Fi, fotos e backup testado, segurança e uma aula prática no seu ritmo. Orçamento sob ' +
        'medida, após avaliação gratuita de 20 minutos — nada é cobrado sem a sua aprovação.'
    },
    {
      chaves: ['clinica', 'clínica', 'odontologia', 'dentista'],
      resposta: 'Para clínica odontológica, o que a PROXITI entrega hoje é suporte de TI: rede e Wi-Fi ' +
        'estáveis na recepção, backup dos dados e acessos organizados. Agente no WhatsApp e ' +
        'confirmação automática fazem parte do piloto em construção — sem preço e sem prazo por enquanto.'
    },
    {
      chaves: ['contabilidade', 'contador', 'contabil', 'certidao', 'certidão'],
      resposta: 'Para escritório de contabilidade, o que a PROXITI entrega hoje é suporte de TI: backup ' +
        'e organização de arquivos, acessos seguros e monitoramento. O monitor de certidões faz ' +
        'parte do piloto de automação em construção.'
    },
    {
      chaves: ['minimercado', 'mercado', 'mercadinho', 'pdv', 'estoque'],
      resposta: 'Para minimercado, o que a PROXITI entrega hoje é suporte de TI: suporte ao PDV e à rede, ' +
        'backup dos dados de venda e Wi-Fi estável. Pedido estruturado e alerta de ruptura fazem ' +
        'parte do piloto em construção.'
    },
    {
      chaves: ['advocacia', 'advogado', 'advogada', 'escritorio de advocacia', 'juridico'],
      resposta: 'Para advocacia, o que a PROXITI entrega hoje é suporte de TI: organização de arquivos ' +
        'por caso, backup e acessos controlados. Triagem de mensagens e lembretes automáticos fazem ' +
        'parte do piloto em construção.'
    },
    {
      chaves: ['imobiliaria', 'imobiliária', 'corretor', 'corretora', 'imovel', 'imóvel', 'visita'],
      resposta: 'Para imobiliária e corretor, o que a PROXITI entrega hoje é suporte de TI: rede, backup ' +
        'e organização de acessos e arquivos. Triagem de leads e agendamento automático fazem parte ' +
        'do piloto em construção.'
    },
    {
      chaves: ['salao', 'salão', 'estetica', 'estética', 'beleza', 'barbearia', 'manicure'],
      resposta: 'Para salão e estética, o que a PROXITI entrega hoje é suporte de TI: Wi-Fi, backup da ' +
        'agenda e dos dados. Agendamento e confirmação automáticos fazem parte do piloto em construção.'
    },
    {
      chaves: ['restaurante', 'lanchonete', 'pizzaria', 'bar', 'reserva de mesa'],
      resposta: 'Para restaurante, o que a PROXITI entrega hoje é suporte de TI: rede e Wi-Fi estáveis, ' +
        'suporte ao sistema de pedidos e backup. Pedido estruturado e confirmação automática fazem ' +
        'parte do piloto em construção.'
    },
    {
      chaves: ['escola', 'creche', 'curso', 'aluno', 'pais', 'professor'],
      resposta: 'Para escola e creche, o que a PROXITI entrega hoje é suporte de TI: backup dos registros, ' +
        'organização de acessos e suporte. Comunicação automática com os pais faz parte do piloto em construção.'
    },
    {
      chaves: ['oficina', 'mecanica', 'mecânica', 'carro', 'conserto'],
      resposta: 'Para oficina, o que a PROXITI entrega hoje é suporte de TI: backup dos registros de ' +
        'serviço, rede estável e suporte. Atualização automática de status faz parte do piloto em construção.'
    },
    {
      chaves: ['e-commerce', 'ecommerce', 'loja virtual', 'loja online', 'venda online'],
      resposta: 'Para e-commerce de bairro, o que a PROXITI entrega hoje é suporte de TI: backup dos ' +
        'pedidos, rede estável e suporte. Pedido estruturado e aviso automático fazem parte do piloto ' +
        'em construção.'
    },
    {
      chaves: ['segmento', 'segmentos', 'meu segmento', 'para quem', 'quais empresas', 'nicho'],
      resposta: 'A PROXITI atende clínicas e odontologia, contabilidade, advocacia, imobiliárias e corretores, ' +
        'minimercados, salões e estética, restaurantes, escolas e creches, oficinas e e-commerce de bairro — ' +
        'com suporte de TI. IA e automação para esses segmentos estão no piloto em construção. Se o seu ' +
        'segmento não está aqui e você depende de computador, rede e dados todo dia, o diagnóstico ' +
        'gratuito serve para você também.'
    },
    {
      chaves: ['simulador', 'simular', 'economia', 'payback', 'calcular', 'conta'],
      resposta: 'Tem um simulador que calcula quanto o tempo perdido custa por mês, com os seus números — ' +
        'sem prometer economia. É a página do simulador, ligada na seção de preços. Ou pede a planilha ' +
        'no diagnóstico gratuito.'
    },
    {
      chaves: ['contato', 'telefone', 'whatsapp', 'ligar', 'email', 'e-mail', 'instagram', 'falar', 'humano', 'pessoa', 'atendente de verdade'],
      resposta: 'Telefone e WhatsApp: (41) 8823-5598. E-mail: contato.proxiti@gmail.com. ' +
        'Instagram: @proxi_ti. Atendimento mediante solicitação — chama no WhatsApp e a gente combina.'
    },
    {
      chaves: ['horario', 'horário', 'funciona', 'abre', 'fecha', 'aberto', 'atendimento'],
      resposta: 'Atendimento mediante solicitação — não tem horário fixo de balcão. Chama no WhatsApp ' +
        '(41) 8823-5598 e a gente combina o melhor horário para você.'
    },
    {
      chaves: ['quem', 'proxiti', 'empresa', 'voce', 'você', 'sobre'],
      resposta: 'A PROXITI é suporte de TI e atendimento doméstico em Curitiba: suporte, monitoramento, ' +
        'backup e segurança — explicados sem jargão. IA e automação estão em construção como piloto.'
    },
    {
      chaves: ['duvida', 'dúvida', 'faq', 'pergunta'],
      resposta: 'Tem uma página só de dúvidas frequentes, com as respostas sobre serviços, preços, piloto e ' +
        'suporte. Se a sua dúvida não estiver lá, pergunta aqui ou chama no WhatsApp.'
    },
    {
      chaves: ['seguranca', 'segurança', 'golpe', 'senha', 'antivirus', 'antivírus'],
      resposta: 'Segurança faz parte da base: antivírus, atualizações, senhas e autenticação em duas ' +
        'etapas configurados do jeito certo — e orientação prática para reconhecer golpes por ' +
        'mensagem, e-mail e telefone. Em casa, isso entra no atendimento doméstico.'
    }
  ];

  /* Sugestões por seção — a assistente reage ao que o visitante está vendo. */
  var IA_SECOES = {
    inicio: {
      rotulo: 'Início',
      dica: 'Você está no começo: o resumo é — suporte de TI, monitoramento e backup, com preço publicado; IA e automação são um piloto em construção.',
      sugestoes: ['Quanto custa?', 'O que é o piloto de IA?', 'Quero o diagnóstico grátis']
    },
    ia: {
      rotulo: 'Serviços',
      dica: 'Estes são os 3 serviços de TI que a PROXITI entrega hoje. Qual deles parece o seu problema?',
      sugestoes: ['Quanto custa a TI gerenciada?', 'O que inclui o suporte?', 'O que é o piloto de IA?']
    },
    segmentos: {
      rotulo: 'Segmentos',
      dica: 'Estes são os segmentos que a PROXITI atende com suporte de TI: clínica, contabilidade, advocacia, imobiliária, minimercado, salão, restaurante, escola, oficina e e-commerce de bairro. IA e automação para eles estão no piloto em construção.',
      sugestoes: ['E para advocacia?', 'E para salão?', 'Meu segmento não está aqui']
    },
    'em-casa': {
      rotulo: 'PROXITI em casa',
      dica: 'Em casa é orçamento sob medida, após avaliação gratuita de 20 minutos.',
      sugestoes: ['Atendem em casa?', 'Como funciona o backup?', 'Quanto custa em casa?']
    },
    precos: {
      rotulo: 'Preços',
      dica: 'Preço publicado antes da conversa. O piloto de IA ainda não tem preço.',
      sugestoes: ['Quanto custa tudo?', 'Como funciona o simulador?', 'O que inclui a base?']
    },
    contato: {
      rotulo: 'Contato',
      dica: 'Chegou no contato: diagnóstico gratuito de 20 minutos, é só preencher o formulário.',
      sugestoes: ['Como começo?', 'Qual o telefone?', 'Quanto tempo demora?']
    }
  };

  /* Contexto por página (fora da home não há seções #inicio/#ia/...). */
  var IA_PAGINAS = {
    '/servicos/': {
      rotulo: 'Serviços',
      dica: 'Aqui estão os serviços de TI que a PROXITI entrega hoje — e o piloto de IA em construção.',
      sugestoes: ['Quanto custa a TI gerenciada?', 'O que inclui a base?', 'O que é o piloto de IA?']
    },
    '/atendimento/': {
      rotulo: 'Atendimento',
      dica: 'Aqui você vê a demonstração do piloto de IA, abre um chamado de suporte ou entra na Minha PROXITI.',
      sugestoes: ['Quero ver a demonstração', 'Como abro um chamado?', 'Qual o telefone?']
    },
    '/simulador/': {
      rotulo: 'Simulador',
      dica: 'O simulador mostra quanto o tempo perdido custa por mês, com os seus números — sem prometer economia.',
      sugestoes: ['Quanto custa tudo?', 'O que é o piloto de IA?', 'Quero o diagnóstico grátis']
    },
    '/duvidas/': {
      rotulo: 'Dúvidas',
      dica: 'Estas são as dúvidas frequentes. Se a sua não estiver aqui, pergunta — ou chama no WhatsApp.',
      sugestoes: ['Atendem em casa?', 'O que é o piloto de IA?', 'Preciso assinar contrato?']
    }
  };

  var IA_CONTEXTO_PADRAO = {
    dica: 'Você está navegando no site da PROXITI — pergunta sobre serviços, preços ou atendimento.',
    sugestoes: ['Quanto custa?', 'O que é o piloto de IA?', 'Qual o telefone?']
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
    iniciarAssistente();
    iniciarParallax();
    iniciarPublico();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();

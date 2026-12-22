/**
 * agente-demo.js — Demonstração interativa do agente de IA (PROXITI)
 * ------------------------------------------------------------------
 * Chat de demonstração embutido na home e em /atendimento/.
 * O visitante escreve como paciente/cliente e vê o agente responder
 * seguindo as regras da Clínica Sorriso (fictícia, criada só para
 * esta demonstração).
 *
 * REGRAS DA CLÍNICA SORRISO (fictícia, criada só para esta demonstração):
 *  - Atende segunda a sexta, 8h–18h; sábado, 8h–12h; domingo fechado.
 *  - Emergência é atendida no mesmo dia, dentro do horário, sem taxa extra.
 *  - A consulta é confirmada 24h antes (pelo WhatsApp).
 *  - O agente remarca sozinho e oferece a vaga liberada à lista de espera.
 *
 * REGRA DURA: o agente NUNCA inventa endereço, convênio, preço ou
 * política. O que ele não souber, ele transfere para a recepção/humano.
 *
 * Características técnicas:
 *  - JavaScript puro, sem dependências e sem nenhuma requisição de rede.
 *  - Resposta por palavras-chave (texto livre) + botões de mensagens prontas.
 *  - Indicador de "digitando..." antes da resposta (suprimido quando o
 *    usuário pede movimento reduzido — prefers-reduced-motion).
 *  - Horário de funcionamento calculado com a hora real do visitante.
 *  - Dispara o evento `proxiti:demo-fluxo` a cada resposta, para o
 *    arquivo efeitos-ia.js animar a faixa de fluxo da automação.
 *  - Acessível: role="log" com aria-live, rótulos e botões reais.
 *
 * Uso (a inserção nas páginas está em INSERCAO.md — este arquivo só
 * precisa do elemento de montagem):
 *   <div id="agente-demo" data-agente-demo></div>
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Configuração — regras da Clínica Sorriso (demonstração)             */
  /* ------------------------------------------------------------------ */

  var CLINICA = {
    nome: 'Clínica Sorriso',
    horarios: 'segunda a sexta, das 8h às 18h, e sábado, das 8h às 12h',
    abreMin: 8 * 60,
    fechaSemanaMin: 18 * 60,
    fechaSabadoMin: 12 * 60
  };

  var MENSAGEM_ABERTURA =
    'Olá! Eu sou o agente da Clínica Sorriso (fictícia, só nesta demonstração). Posso informar horários, ' +
    'atender emergências, confirmar ou remarcar consultas. ' +
    'Escreva sua mensagem ou toque em uma sugestão abaixo.';

  var TRANSFERENCIA =
    'Isso eu não tenho como confirmar por aqui — e prefiro não inventar. ' +
    'Vou passar para a recepção, que te responde por aqui mesmo. ' +
    'Você não precisa repetir nada: eu já deixo o contexto registrado.';

  var SUGESTOES = [
    { rotulo: 'Quais são os horários?', texto: 'Quais são os horários de atendimento?' },
    { rotulo: 'É emergência, e agora?', texto: 'Estou com uma emergência, o que eu faço?' },
    { rotulo: 'Remarcar minha consulta de amanhã', texto: 'Quero remarcar minha consulta de amanhã' },
    { rotulo: 'Confirmar minha consulta', texto: 'Quero confirmar minha consulta' },
    { rotulo: 'Vocês atendem meu convênio?', texto: 'Vocês atendem meu convênio?' },
    { rotulo: 'Qual é o endereço?', texto: 'Qual é o endereço da clínica?' }
  ];

  /* Números de EXEMPLO — nunca apresentar como resultado real. */
  var ESTATISTICAS_EXEMPLO = [
    { valor: 128, sufixo: '', rotulo: 'perguntas respondidas pelo agente' },
    { valor: 96, sufixo: '%', rotulo: 'resolvidas sem precisar de humano' },
    { valor: 3, sufixo: ' s', rotulo: 'tempo médio de resposta' }
  ];

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */

  function normalizar(texto) {
    return (texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function contem(texto, palavras) {
    return palavras.some(function (p) { return texto.indexOf(p) !== -1; });
  }

  function movimentoReduzido() {
    return window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function esperar(ms) {
    return new Promise(function (res) { setTimeout(res, ms); });
  }

  /* Horário de funcionamento no momento da visita (hora local). */
  function estadoAgora(data) {
    var d = data || new Date();
    var dia = d.getDay(); /* 0 = domingo ... 6 = sábado */
    var min = d.getHours() * 60 + d.getMinutes();

    if (dia === 0) return { aberto: false, proxima: 'segunda-feira às 8h' };
    if (dia === 6) {
      if (min < CLINICA.abreMin) return { aberto: false, proxima: 'hoje às 8h' };
      if (min < CLINICA.fechaSabadoMin) return { aberto: true, fecha: '12h' };
      return { aberto: false, proxima: 'segunda-feira às 8h' };
    }
    if (min < CLINICA.abreMin) return { aberto: false, proxima: 'hoje às 8h' };
    if (min < CLINICA.fechaSemanaMin) return { aberto: true, fecha: '18h' };
    if (dia === 5) return { aberto: false, proxima: 'amanhã (sábado) às 8h' };
    return { aberto: false, proxima: 'amanhã às 8h' };
  }

  /* ------------------------------------------------------------------ */
  /* Cérebro do agente — resposta por palavras-chave                     */
  /* Retorna { texto, fluxo } onde `fluxo` alimenta a faixa de fluxo.    */
  /* ------------------------------------------------------------------ */

  /* Dias e períodos, na forma normalizada (sem acento/hífen) → exibição. */
  var DIAS_EXIBICAO = {
    'semana que vem': 'semana que vem',
    'segunda feira': 'segunda-feira', 'segunda': 'segunda-feira',
    'terca feira': 'terça-feira', 'terca': 'terça-feira',
    'quarta feira': 'quarta-feira', 'quarta': 'quarta-feira',
    'quinta feira': 'quinta-feira', 'quinta': 'quinta-feira',
    'sexta feira': 'sexta-feira', 'sexta': 'sexta-feira',
    'sabado': 'sábado', 'domingo': 'domingo',
    'amanha': 'amanhã', 'hoje': 'hoje'
  };
  var PERIODOS_EXIBICAO = {
    'de manha': 'de manhã', 'da manha': 'da manhã',
    'a tarde': 'à tarde', 'de tarde': 'de tarde',
    'a noite': 'à noite', 'de noite': 'de noite'
  };

  function extrairDiaEPeriodo(texto) {
    /* Casa o termo mais longo primeiro ("quinta feira" antes de "quinta"). */
    var dias = Object.keys(DIAS_EXIBICAO).sort(function (a, b) { return b.length - a.length; });
    var dia = null;
    dias.forEach(function (d) {
      if (!dia && texto.indexOf(d) !== -1) dia = DIAS_EXIBICAO[d];
    });
    var periodo = null;
    Object.keys(PERIODOS_EXIBICAO).forEach(function (p) {
      if (!periodo && texto.indexOf(p) !== -1) periodo = PERIODOS_EXIBICAO[p];
    });
    if (!dia) return null;
    return periodo ? dia + ' ' + periodo : dia;
  }

  function responder(textoOriginal, estado) {
    var texto = normalizar(textoOriginal);

    /* 1. Continuação de uma remarcação: o visitante informou o dia. */
    if (estado.aguardandoDia) {
      if (contem(texto, ['cancelar', 'cancela', 'desiste', 'deixa pra la', 'nao quero'])) {
        estado.aguardandoDia = false;
        return {
          texto: 'Sem problema — deixei sua consulta como estava. Se mudar de ideia, é só me chamar.',
          fluxo: 'geral'
        };
      }
      var quando = extrairDiaEPeriodo(texto);
      if (quando) {
        estado.aguardandoDia = false;
        return {
          texto: 'Pronto! Sua consulta foi remarcada para ' + quando + '. ' +
            'Você recebe a confirmação 24h antes pelo WhatsApp. Quer mais alguma coisa?',
          fluxo: 'remarcacao'
        };
      }
      return {
        texto: 'Pode me dizer o dia e o período? Por exemplo: "quinta-feira de manhã" ou "sábado".',
        fluxo: 'geral'
      };
    }

    /* 2. Convênio, endereço e preço: o agente NÃO sabe — transfere. */
    if (contem(texto, ['convenio', 'plano de saude', 'plano', 'unimed', 'amil',
        'bradesco saude', 'sulamerica', 'hapvida', 'notredame', 'intermedica', 'cobre'])) {
      return { texto: TRANSFERENCIA, fluxo: 'repasse' };
    }
    if (contem(texto, ['endereco', 'onde fica', 'localizacao', 'como chego', 'rua',
        'bairro', 'cep', 'onde voces ficam', 'onde fica a clinica'])) {
      return { texto: TRANSFERENCIA, fluxo: 'repasse' };
    }
    if (contem(texto, ['preco', 'valor', 'quanto custa', 'quanto e', 'tabela de preco',
        'consulta quanto', 'qual o valor', 'custa quanto'])) {
      return { texto: TRANSFERENCIA, fluxo: 'repasse' };
    }

    /* 3. Falar com humano / recepção. */
    if (contem(texto, ['humano', 'atendente', 'recepcao', 'falar com alguem',
        'falar com uma pessoa', 'pessoa de verdade', 'gerente', 'alguem ai'])) {
      return {
        texto: 'Claro — estou passando sua conversa para a recepção. ' +
          'Uma pessoa da clínica assume daqui, sem você precisar repetir nada.',
        fluxo: 'repasse'
      };
    }

    /* 4. Emergência: mesmo dia, dentro do horário, sem taxa extra. */
    if (contem(texto, ['emergencia', 'dor', 'urgente', 'urgencia', 'sangrando',
        'quebrou', 'acidente', 'inchado', 'febre alta', 'nao aguento'])) {
      var agora = estadoAgora();
      var status = agora.aberto
        ? 'Estamos abertos agora (hoje até às ' + agora.fecha + '). Pode vir direto para a recepção.'
        : 'Agora estamos fechados — abrimos ' + agora.proxima + '.';
      return {
        texto: 'Emergência é atendida no mesmo dia, sem taxa extra, dentro do ' +
          'horário de funcionamento (' + CLINICA.horarios + '). ' + status +
          ' Se a dor piorar, procure atendimento imediato.',
        fluxo: 'emergencia'
      };
    }

    /* 5. Cancelar / desmarcar: a vaga vai para a lista de espera. */
    if (contem(texto, ['cancelar', 'desmarcar', 'cancelamento', 'nao vou poder ir',
        'nao poderei ir', 'desistir'])) {
      return {
        texto: 'Pronto, sua consulta foi desmarcada. A vaga liberada já foi ' +
          'oferecida para a próxima pessoa da lista de espera. ' +
          'Quando quiser, eu remarco para você.',
        fluxo: 'cancelamento'
      };
    }

    /* 6. Remarcar: se já disser o dia, confirma; senão, pergunta o dia. */
    if (contem(texto, ['remarcar', 'mudar minha consulta', 'trocar minha consulta',
        'mudar o dia', 'trocar o dia', 'adiar', 'antecipar', 'mudar o horario'])) {
      var diaDito = extrairDiaEPeriodo(texto);
      if (diaDito) {
        return {
          texto: 'Pronto! Sua consulta foi remarcada para ' + diaDito + '. ' +
            'Você recebe a confirmação 24h antes pelo WhatsApp. Quer mais alguma coisa?',
          fluxo: 'remarcacao'
        };
      }
      estado.aguardandoDia = true;
      return {
        texto: 'Posso remarcar, sim. Para qual dia você prefere? ' +
          'Por exemplo: "quinta-feira de manhã" ou "sábado".',
        fluxo: 'geral'
      };
    }

    /* 7. Confirmar consulta: confirmação 24h antes. */
    if (contem(texto, ['confirmar', 'confirmacao', 'confirmo', 'confirmado',
        'pode confirmar', 'confirmada'])) {
      return {
        texto: 'Consulta confirmada! Você recebe um lembrete 24h antes pelo ' +
          'WhatsApp, e qualquer mudança eu aviso por aqui. Até lá!',
        fluxo: 'confirmacao'
      };
    }

    /* 8. Lista de espera. */
    if (contem(texto, ['lista de espera', 'lista', 'vaga', 'desistencia',
        'alguem cancelou', 'encaixe'])) {
      estado.ofereceuLista = true;
      return {
        texto: 'Temos lista de espera, sim. Quando uma vaga é liberada, ela é ' +
          'oferecida primeiro para quem está na lista. Quer que eu coloque ' +
          'você nela? É só responder "sim".',
        fluxo: 'lista-espera'
      };
    }
    if (estado.ofereceuLista &&
        (texto === 'sim' || texto === 'quero' || texto === 'pode colocar')) {
      estado.ofereceuLista = false;
      return {
        texto: 'Pronto, você entrou na lista de espera. Assim que uma vaga ' +
          'aparecer no horário que você procura, eu aviso por aqui.',
        fluxo: 'lista-espera'
      };
    }

    /* 9. Horários de funcionamento (com o status de agora). */
    if (contem(texto, ['horario', 'funciona', 'abre', 'fecha', 'atendimento',
        'que horas', 'funcionamento', 'aberto', 'fechado'])) {
      var st = estadoAgora();
      var fraseStatus = st.aberto
        ? 'Estamos abertos agora — hoje até às ' + st.fecha + '.'
        : 'Agora estamos fechados — abrimos ' + st.proxima + '.';
      return {
        texto: 'Atendemos ' + CLINICA.horarios + '. ' + fraseStatus,
        fluxo: 'horarios'
      };
    }

    /* 10. Saudação e agradecimento. */
    if (contem(texto, ['ola', 'oi', 'bom dia', 'boa tarde', 'boa noite', 'hey', 'opa'])) {
      return {
        texto: 'Olá! Tudo bem? Posso informar horários, atender uma emergência, ' +
          'confirmar ou remarcar sua consulta. O que você precisa?',
        fluxo: 'saudacao'
      };
    }
    if (contem(texto, ['obrigado', 'obrigada', 'valeu', 'agradeco', 'agradeço'])) {
      return {
        texto: 'Por nada! Se precisar de mais alguma coisa — horários, remarcação ' +
          'ou confirmação — é só chamar.',
        fluxo: 'geral'
      };
    }

    /* 11. Resposta padrão: não inventar — transferir. */
    return {
      texto: 'Não consigo responder isso com segurança, e prefiro não inventar. ' +
        'Vou passar para a recepção, que te responde por aqui mesmo. ' +
        'Enquanto isso, posso ajudar com horários, emergência, confirmação ou remarcação.',
      fluxo: 'repasse'
    };
  }

  var LEGENDAS_FLUXO = {
    saudacao: 'Conversa iniciada — exemplo',
    horarios: 'Horários informados — exemplo',
    emergencia: 'Emergência priorizada no mesmo dia — exemplo',
    confirmacao: 'Consulta confirmada na agenda — exemplo',
    remarcacao: 'Consulta remarcada na agenda — exemplo',
    cancelamento: 'Vaga liberada para a lista de espera — exemplo',
    'lista-espera': 'Entrada na lista de espera registrada — exemplo',
    repasse: 'Repassado para a recepção — exemplo',
    geral: 'Resposta registrada — exemplo'
  };

  /* ------------------------------------------------------------------ */
  /* Construção do widget                                                */
  /* ------------------------------------------------------------------ */

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto !== undefined && texto !== null) n.textContent = texto;
    return n;
  }

  function montar(mount) {
    var estado = { aguardandoDia: false, ofereceuLista: false };

    var raiz = el('section', 'agente-demo efeito-ia');
    raiz.setAttribute('aria-label', 'Demonstração interativa do agente de IA');

    /* Aviso de demonstração — sempre visível. */
    var aviso = el('p', 'agente-demo-aviso',
      'DEMONSTRAÇÃO · Piloto em construção, sem preço, sem prazo e sem venda. A Clínica Sorriso ' +
      'é fictícia e isto não é o atendimento real da PROXITI.');
    raiz.appendChild(aviso);

    /* Cabeçalho do chat. */
    var cabecalho = el('div', 'agente-demo-cabecalho');
    var avatar = el('span', 'agente-demo-avatar', 'S');
    avatar.setAttribute('aria-hidden', 'true');
    var cabecalhoTexto = el('div', 'agente-demo-cabecalho-texto');
    cabecalhoTexto.appendChild(el('strong', null, 'Agente da ' + CLINICA.nome));
    var status = el('span', 'agente-demo-status');
    var ponto = el('span', 'agente-demo-ponto-online');
    ponto.setAttribute('aria-hidden', 'true');
    status.appendChild(ponto);
    status.appendChild(document.createTextNode(' demonstração roteirizada'));
    cabecalhoTexto.appendChild(status);
    cabecalho.appendChild(avatar);
    cabecalho.appendChild(cabecalhoTexto);
    cabecalho.appendChild(el('span', 'agente-demo-selo', 'DEMO'));
    raiz.appendChild(cabecalho);

    /* Linha de apresentação (efeito de digitação via efeitos-ia.js). */
    var intro = el('p', 'agente-demo-intro efeito-digitacao',
      'Veja a ideia funcionando: pergunte, remarque, confirme — na demonstração, ele responde sozinho.');
    intro.setAttribute('data-texto-digitacao',
      'Veja a ideia funcionando: pergunte, remarque, confirme — na demonstração, ele responde sozinho.');
    raiz.appendChild(intro);

    /* Faixa de fluxo da automação: mensagem → resposta → registro. */
    var fluxo = el('div', 'agente-demo-fluxo');
    fluxo.setAttribute('aria-hidden', 'true');
    var passos = ['Mensagem recebida', 'Agente responde', 'Ação registrada'];
    var passoEls = passos.map(function (rotulo, i) {
      var passo = el('div', 'agente-demo-fluxo-passo');
      passo.appendChild(el('span', 'agente-demo-fluxo-numero', String(i + 1)));
      passo.appendChild(el('span', 'agente-demo-fluxo-rotulo', rotulo));
      fluxo.appendChild(passo);
      return passo;
    });
    raiz.appendChild(fluxo);
    var legendaFluxo = el('p', 'agente-demo-fluxo-legenda', 'Aguardando sua primeira mensagem…');
    raiz.appendChild(legendaFluxo);

    /* Histórico de mensagens. */
    var mensagens = el('div', 'agente-demo-mensagens');
    mensagens.setAttribute('role', 'log');
    mensagens.setAttribute('aria-live', 'polite');
    mensagens.setAttribute('aria-label', 'Conversa de demonstração');
    raiz.appendChild(mensagens);

    /* Botões de mensagens prontas. */
    var sugestoes = el('div', 'agente-demo-sugestoes');
    sugestoes.setAttribute('aria-label', 'Mensagens prontas — toque para enviar');
    SUGESTOES.forEach(function (s) {
      var btn = el('button', 'agente-demo-sugestao', s.rotulo);
      btn.type = 'button';
      btn.addEventListener('click', function () { enviar(s.texto); });
      sugestoes.appendChild(btn);
    });
    raiz.appendChild(sugestoes);

    /* Campo de texto livre. */
    var form = el('form', 'agente-demo-form');
    form.setAttribute('aria-label', 'Escrever mensagem para o agente de demonstração');
    var campo = el('input', 'agente-demo-campo');
    campo.type = 'text';
    campo.maxLength = 200;
    campo.setAttribute('placeholder', 'Escreva como paciente… ex.: "qual o horário de sábado?"');
    campo.setAttribute('aria-label', 'Sua mensagem');
    campo.setAttribute('autocomplete', 'off');
    var btnEnviar = el('button', 'agente-demo-enviar', 'Enviar');
    btnEnviar.type = 'submit';
    btnEnviar.setAttribute('aria-label', 'Enviar mensagem');
    form.appendChild(campo);
    form.appendChild(btnEnviar);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var valor = campo.value.trim();
      if (!valor) return;
      campo.value = '';
      enviar(valor);
    });
    raiz.appendChild(form);

    /* Rodapé: contadores de exemplo + nota. */
    var rodape = el('footer', 'agente-demo-rodape');
    var statsTitulo = el('p', 'agente-demo-stats-titulo',
      'Números de exemplo — demonstração, não são resultados reais:');
    rodape.appendChild(statsTitulo);
    var stats = el('div', 'agente-demo-stats');
    ESTATISTICAS_EXEMPLO.forEach(function (s) {
      var stat = el('div', 'agente-demo-stat');
      var numero = el('span', 'agente-demo-stat-numero', '0');
      numero.setAttribute('data-contador-exemplo', String(s.valor));
      if (s.sufixo) numero.setAttribute('data-contador-sufixo', s.sufixo);
      stat.appendChild(numero);
      stat.appendChild(el('span', 'agente-demo-stat-rotulo', s.rotulo));
      stats.appendChild(stat);
    });
    rodape.appendChild(stats);
    rodape.appendChild(el('p', 'agente-demo-nota',
      'O agente nunca inventa endereço, convênio, preço ou política: ' +
      'o que ele não sabe, ele passa para a recepção.'));
    raiz.appendChild(rodape);

    mount.appendChild(raiz);

    /* -------------------------------------------------------------- */
    /* Envio e resposta                                                */
    /* -------------------------------------------------------------- */

    var processando = false;

    function rolarParaFim() {
      mensagens.scrollTop = mensagens.scrollHeight;
    }

    function adicionarMensagem(texto, quem) {
      var bolha = el('div', 'agente-demo-msg agente-demo-msg--' + quem, texto);
      mensagens.appendChild(bolha);
      rolarParaFim();
      return bolha;
    }

    function animarFluxo(tipo) {
      passoEls.forEach(function (p) {
        p.classList.remove('agente-demo-fluxo-passo--ativo', 'agente-demo-fluxo-passo--concluido');
      });
      legendaFluxo.textContent = LEGENDAS_FLUXO[tipo] || LEGENDAS_FLUXO.geral;
      if (movimentoReduzido()) {
        passoEls.forEach(function (p) { p.classList.add('agente-demo-fluxo-passo--concluido'); });
        return;
      }
      passoEls.forEach(function (p, i) {
        setTimeout(function () { p.classList.add('agente-demo-fluxo-passo--ativo'); }, i * 320);
        setTimeout(function () {
          p.classList.remove('agente-demo-fluxo-passo--ativo');
          p.classList.add('agente-demo-fluxo-passo--concluido');
        }, i * 320 + 320);
      });
      document.dispatchEvent(new CustomEvent('proxiti:demo-fluxo', {
        detail: { tipo: tipo, legenda: LEGENDAS_FLUXO[tipo] || LEGENDAS_FLUXO.geral }
      }));
    }

    function enviar(textoUsuario) {
      if (processando) return;
      processando = true;
      adicionarMensagem(textoUsuario, 'usuario');
      campo.disabled = true;

      var resposta = responder(textoUsuario, estado);
      var atraso = movimentoReduzido() ? 0 : 650 + Math.random() * 500;

      function responderAgora() {
        adicionarMensagem(resposta.texto, 'agente');
        animarFluxo(resposta.fluxo);
        campo.disabled = false;
        campo.focus();
        processando = false;
      }

      if (atraso === 0) {
        responderAgora();
        return;
      }

      var digitando = el('div', 'agente-demo-msg agente-demo-msg--agente agente-demo-digitando');
      digitando.setAttribute('aria-label', 'O agente está digitando…');
      for (var i = 0; i < 3; i++) digitando.appendChild(el('span', 'agente-demo-ponto'));
      mensagens.appendChild(digitando);
      rolarParaFim();
      setTimeout(function () {
        digitando.remove();
        responderAgora();
      }, atraso);
    }

    /* Mensagem de abertura do agente. */
    adicionarMensagem(MENSAGEM_ABERTURA, 'agente');
  }

  function iniciar() {
    var mounts = document.querySelectorAll('[data-agente-demo]');
    for (var i = 0; i < mounts.length; i++) {
      if (!mounts[i].hasAttribute('data-agente-demo-pronto')) {
        mounts[i].setAttribute('data-agente-demo-pronto', '');
        montar(mounts[i]);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();

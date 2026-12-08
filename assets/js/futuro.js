/**
 * futuro.js — Interações da camada visual V5 "Futuro" (PROXITI)
 * --------------------------------------------------------------
 * Complementa assets/css/futuro.css com seis interações, todas
 * opcionais e sem nenhuma requisição de rede:
 *
 *  1. Barra de progresso de rolagem (fina, gradiente, no topo).
 *  2. Carrossel de exemplos no celular: os 3 cards de #exemplos
 *     viram uma faixa com rolagem por gesto + botões anterior/próximo
 *     e contador "1 de 3". No desktop continua a grade de 3 colunas.
 *     Controles manuais, sem autoplay, pausado por natureza.
 *  3. Brilho que segue o mouse nos cards (só com ponteiro fino e
 *     sem movimento reduzido): preenche --gx/--gy usados pelo CSS.
 *  4. Assistente flutuante com IA: acompanha a navegação, reage à
 *     seção que o visitante está vendo, sugere o próximo passo e
 *     responde perguntas com os dados REAIS publicados no site
 *     (serviços, preços, prazos, contato). Nunca inventa preço,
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
 *  - Nada aqui muda texto, preço, telefone ou formulário. Se este
 *    arquivo falhar, o site continua inteiro — só perde os efeitos.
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
  /* 4. Assistente flutuante com IA (base de conhecimento real)         */
  /* ------------------------------------------------------------------ */

  /* REGRA DURA: o assistente só responde com dados publicados no site.
     Preço, prazo, endereço, convênio e política que não estiverem aqui
     ele NÃO inventa — transfere para o WhatsApp. */
  var IA_WHATSAPP = 'https://wa.me/554188235598?text=' +
    encodeURIComponent('Olá, vim pelo site da PROXITI e quero conversar.');

  var IA_SAUDACAO =
    'Oi, eu sou a assistente da PROXITI. Pergunta direto, sem jargão — ' +
    'e sem vergonha: senha "123456" eu já vi, não vou julgar. ' +
    'O que você quer resolver?';

  var IA_TRANSFERENCIA =
    'Isso eu não sei responder com segurança — e prefiro não inventar. ' +
    'Chama a gente no WhatsApp que uma pessoa responde: ';

  var IA_BASE = [
    {
      chaves: ['preco', 'preços', 'precos', 'quanto custa', 'qual o valor', 'valor', 'custa quanto', 'tabela'],
      resposta: 'Preço publicado, sem surpresa: diagnóstico de automação grátis (20–30 min); ' +
        'automação simples, setup R$ 1.500–2.500 + R$ 300–500/mês; agente de IA no WhatsApp, ' +
        'setup R$ 2.500–4.000 + R$ 590–990/mês; processo médio, setup R$ 4.000–8.000 + ' +
        'R$ 990–1.500/mês; TI gerenciada + IA a partir de R$ 500/mês; workshop R$ 1.500–3.000 ' +
        'e hora avulsa R$ 150–200/h. O valor final do seu caso é confirmado na proposta, ' +
        'válida por 7 dias. Quer a conta com os seus números? Tem o simulador na página de preços.'
    },
    {
      chaves: ['agente', 'whatsapp', 'atendente', 'responde'],
      resposta: 'O agente de IA mora no WhatsApp da empresa: responde na hora — inclusive de noite — ' +
        'informa horários, agenda, confirma 24h antes e remarca sozinho; lista de espera preenche ' +
        'a vaga. O que ele não resolve, ele passa para você. Setup R$ 2.500–4.000 + R$ 590–990/mês. ' +
        'Quer ver ele trabalhando? Tem um demo interativo no topo da página inicial.'
    },
    {
      chaves: ['automacao simples', 'automação simples', '1 fluxo', 'um fluxo', 'fluxo'],
      resposta: 'Automação simples é 1 processo repetitivo que hoje é manual passando a acontecer ' +
        'sozinho — 1 fluxo, 2–3 sistemas, teste com dados reais e alerta de falha. ' +
        'Setup R$ 1.500–2.500 + R$ 300–500/mês.'
    },
    {
      chaves: ['processo medio', 'processo médio', 'medio', 'médio'],
      resposta: 'Automação de processo médio é para o processo que atravessa mais de um sistema e hoje ' +
        'depende de planilha, telefone e memória: 2–4 fluxos integrados, status visível e relatório ' +
        'mensal. Setup R$ 4.000–8.000 + R$ 990–1.500/mês.'
    },
    {
      chaves: ['ti gerenciada', 'suporte', 'base', 'mensalidade', 'monitoramento', 'backup'],
      resposta: 'A base é suporte, monitoramento e backup a partir de R$ 500/mês, com 1 automação simples ' +
        'incluída. É a base que mantém tudo funcionando enquanto a automação devolve o tempo.'
    },
    {
      chaves: ['diagnostico', 'diagnóstico', 'gratis', 'grátis', 'avaliacao', 'avaliação', '20 min', '20min', 'comecar', 'começar', 'inicio', 'início'],
      resposta: 'Começa pelo diagnóstico gratuito de 20 minutos: você conta onde perde tempo, a gente ' +
        'mapeia 1 processo e diz o que automatizar primeiro — e quanto economiza por mês. ' +
        'Depois vem o teste de 7 dias, e o serviço vai ao ar em 1 a 3 semanas, com 30 dias de ' +
        'ajuste incluído. É só preencher o formulário no fim da página.'
    },
    {
      chaves: ['teste', '7 dias', 'testar', 'experimentar'],
      resposta: 'O teste dura 7 dias, com perguntas reais, antes de fechar qualquer coisa. Se a conta ' +
        'não fechar para você, a gente diz — e não vende. Primeiro passo é o diagnóstico gratuito.'
    },
    {
      chaves: ['prazo', 'quanto tempo', 'demora', 'quando fica pronto'],
      resposta: 'Depois do diagnóstico e do teste de 7 dias, o serviço vai ao ar em 1 a 3 semanas, ' +
        'com 30 dias de ajuste acompanhado. Exemplo: clínica em 2 semanas, contabilidade em ' +
        '3 semanas, minimercado em 10 dias úteis.'
    },
    {
      chaves: ['casa', 'residencial', 'domestico', 'doméstico', 'wifi', 'wi-fi', 'computador lento', 'fotos'],
      resposta: 'Em casa a PROXITI atende com o mesmo cuidado, sem contrato de empresa: computador e ' +
        'Wi-Fi, fotos e backup testado, segurança e uma aula prática no seu ritmo. Orçamento sob ' +
        'medida, após avaliação gratuita de 20 minutos — nada é cobrado sem a sua aprovação.'
    },
    {
      chaves: ['clinica', 'clínica', 'odontologia', 'dentista'],
      resposta: 'Para clínica odontológica o pacote de referência é agente + confirmação: setup R$ 2.900 + ' +
        'R$ 690/mês (até 500 atendimentos), ferramentas incluídas no 1º ano, 2 semanas para o ar e ' +
        '30 dias de ajuste. No 1º mês o dono percebe: menos ligação de confirmação e menos falta.'
    },
    {
      chaves: ['contabilidade', 'contador', 'contabil', 'certidao', 'certidão'],
      resposta: 'Para escritório de contabilidade o pacote de referência é o monitor de certidões: ' +
        'setup R$ 4.500 + R$ 990/mês, 3 semanas para o ar. Não inclui responsabilidade tributária ' +
        'nem assinatura de documentos.'
    },
    {
      chaves: ['minimercado', 'mercado', 'mercadinho', 'pdv', 'estoque'],
      resposta: 'Para minimercado o pacote de referência é pedido + ruptura: setup R$ 1.900 + R$ 390/mês, ' +
        '10 dias úteis para o ar. Não inclui sistema de PDV novo nem entrega própria.'
    },
    {
      chaves: ['advocacia', 'advogado', 'advogada', 'escritorio de advocacia', 'juridico'],
      resposta: 'Para advocacia a automação cuida do repetitivo: triagem de mensagens, lembretes de prazo ' +
        'e organização de documentos por caso — o que hoje fica espalhado entre WhatsApp, e-mail e ' +
        'planilha. O valor do seu caso sai no diagnóstico gratuito, sem compromisso.'
    },
    {
      chaves: ['imobiliaria', 'imobiliária', 'corretor', 'corretora', 'imovel', 'imóvel', 'visita'],
      resposta: 'Para imobiliária e corretor a automação cuida do lead que esfria: triagem de quem demonstrou ' +
        'interesse, agendamento de visitas e retorno automático. O valor do seu caso sai no diagnóstico gratuito.'
    },
    {
      chaves: ['salao', 'salão', 'estetica', 'estética', 'beleza', 'barbearia', 'manicure'],
      resposta: 'Para salão e estética a automação cuida da agenda: agendamento, confirmação 24h antes e ' +
        'remarcação sozinha, sem a recepção no telefone. O valor do seu caso sai no diagnóstico gratuito.'
    },
    {
      chaves: ['restaurante', 'lanchonete', 'pizzaria', 'bar', 'reserva de mesa'],
      resposta: 'Para restaurante a automação organiza o que chega por vários canais ao mesmo tempo: pedido ' +
        'estruturado por WhatsApp, confirmação de reserva e aviso de preparo e retirada. O valor do seu ' +
        'caso sai no diagnóstico gratuito.'
    },
    {
      chaves: ['escola', 'creche', 'curso', 'aluno', 'pais', 'professor'],
      resposta: 'Para escola e creche a automação cuida da comunicação com os pais: avisos, lembretes e ' +
        'confirmações automáticas, em vez de um por um no telefone. O valor do seu caso sai no diagnóstico gratuito.'
    },
    {
      chaves: ['oficina', 'mecanica', 'mecânica', 'carro', 'conserto'],
      resposta: 'Para oficina a automação organiza o serviço: registro, atualização de status e aviso de ' +
        'retirada para o cliente — sem depender do telefone e da memória. O valor do seu caso sai no diagnóstico gratuito.'
    },
    {
      chaves: ['e-commerce', 'ecommerce', 'loja virtual', 'loja online', 'venda online'],
      resposta: 'Para e-commerce de bairro a automação organiza o pedido por WhatsApp: pedido estruturado, ' +
        'resposta de status e aviso de entrega ou retirada. O valor do seu caso sai no diagnóstico gratuito.'
    },
    {
      chaves: ['segmento', 'segmentos', 'meu segmento', 'para quem', 'quais empresas', 'nicho'],
      resposta: 'A PROXITI atende clínicas e odontologia, contabilidade, advocacia, imobiliárias e corretores, ' +
        'minimercados, salões e estética, restaurantes, escolas e creches, oficinas e e-commerce de bairro. ' +
        'Se o seu segmento não está aqui e você atende pelo WhatsApp com processo repetitivo, o diagnóstico gratuito serve para você também.'
    },
    {
      chaves: ['simulador', 'simular', 'economia', 'payback', 'calcular', 'conta'],
      resposta: 'Tem um simulador que calcula a economia e o payback com os seus números — é a página ' +
        'do simulador, ligada na seção de preços. Ou pede a planilha no diagnóstico gratuito.'
    },
    {
      chaves: ['contato', 'telefone', 'ligar', 'email', 'e-mail', 'instagram', 'falar', 'humano', 'pessoa', 'atendente de verdade'],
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
      resposta: 'A PROXITI coloca IA e automação no WhatsApp e nos processos da pequena empresa de ' +
        'Curitiba — e o suporte de TI continua por perto para nada parar. Menos tempo perdido no ' +
        'WhatsApp, mais dinheiro no fim do mês.'
    },
    {
      chaves: ['duvida', 'dúvida', 'faq', 'pergunta'],
      resposta: 'Tem uma página só de dúvidas frequentes, com as respostas sobre IA, compra, teste e ' +
        'suporte. Se a sua dúvida não estiver lá, pergunta aqui ou chama no WhatsApp.'
    },
    {
      chaves: ['seguranca', 'segurança', 'golpe', 'senha', 'antivirus', 'antivírus'],
      resposta: 'Segurança faz parte da base: antivírus, atualizações, senhas e autenticação em duas ' +
        'etapas configurados do jeito certo — e orientação prática para reconhecer golpes por ' +
        'mensagem, e-mail e telefone. Em casa, isso entra no atendimento doméstico.'
    }
  ];

  /* Sugestões por seção — a IA reage ao que o visitante está vendo. */
  var IA_SECOES = {
    inicio: {
      rotulo: 'Início',
      dica: 'Você está no começo: o resumo é — agente de IA no WhatsApp + automação do repetitivo, com preço publicado.',
      sugestoes: ['Quanto custa?', 'O que é o agente de IA?', 'Quero o diagnóstico grátis']
    },
    ia: {
      rotulo: 'Serviços',
      dica: 'Estes são os 3 serviços de IA. Qual deles parece o seu problema?',
      sugestoes: ['Quanto custa o agente?', 'O que é automação simples?', 'O que é processo médio?']
    },
    exemplos: {
      rotulo: 'Exemplos',
      dica: 'Estes são pacotes de referência com preço. O valor final do seu caso sai na proposta.',
      sugestoes: ['Quanto custa para clínica?', 'E para contabilidade?', 'E para minimercado?']
    },
    segmentos: {
      rotulo: 'Segmentos',
      dica: 'Estes são os segmentos que mais ganham com automação: clínica, contabilidade, advocacia, imobiliária, minimercado, salão, restaurante, escola, oficina e e-commerce de bairro.',
      sugestoes: ['E para advocacia?', 'E para salão?', 'Meu segmento não está aqui']
    },
    'em-casa': {
      rotulo: 'PROXITI em casa',
      dica: 'Em casa é orçamento sob medida, após avaliação gratuita de 20 minutos.',
      sugestoes: ['Atendem em casa?', 'Como funciona o backup?', 'Quanto custa em casa?']
    },
    precos: {
      rotulo: 'Preços',
      dica: 'Preço publicado antes da conversa. Quer a conta com os seus números? Tem o simulador.',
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
      dica: 'Aqui estão os 3 serviços de IA e a base de TI. Qual deles parece o seu problema?',
      sugestoes: ['Quanto custa o agente?', 'O que é automação simples?', 'O que inclui a base?']
    },
    '/atendimento/': {
      rotulo: 'Atendimento',
      dica: 'Aqui você testa o agente de IA, abre um chamado de suporte ou entra na Minha PROXITI.',
      sugestoes: ['Quero testar o agente', 'Como abro um chamado?', 'Qual o telefone?']
    },
    '/simulador/': {
      rotulo: 'Simulador',
      dica: 'O simulador calcula a economia e o payback com os seus números — é um exemplo, não promessa de resultado.',
      sugestoes: ['Quanto custa tudo?', 'Como funciona o teste de 7 dias?', 'Quero o diagnóstico grátis']
    },
    '/duvidas/': {
      rotulo: 'Dúvidas',
      dica: 'Estas são as dúvidas frequentes. Se a sua não estiver aqui, pergunta — ou chama no WhatsApp.',
      sugestoes: ['Atendem em casa?', 'E se a IA responder errado?', 'Preciso assinar contrato?']
    }
  };

  var IA_CONTEXTO_PADRAO = {
    dica: 'Você está navegando no site da PROXITI — pergunta sobre serviços, preços ou atendimento.',
    sugestoes: ['Quanto custa?', 'O que é o agente de IA?', 'Qual o telefone?']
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
      '<span class="ia-proxiti-botao-texto"><small>Assistente PROXITI</small>Pergunte à IA</span>' +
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
        '<span>online — responde na hora</span></span>' +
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

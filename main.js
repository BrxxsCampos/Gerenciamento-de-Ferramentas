/// Ligação entre o menu, as telas e os dados.
(function () {
  const App = window.App;
  const UI = window.UI;
  const estado = App.estado;

  const PAGINAS = {
    painel: 'Painel',
    ferramentas: 'Ferramentas',
    mecanicos: 'Mecânicos',
    historico: 'Histórico',
  };

  const conteudo = document.getElementById('conteudo');
  const titulo = document.getElementById('titulo-pagina');
  const aviso = document.getElementById('aviso');
  let paginaAtual = 'painel';
  let temporizadorAviso = null;

  // ---------- Avisos ----------
  function mostrarAviso(texto, erro) {
    aviso.textContent = texto;
    aviso.classList.toggle('erro', Boolean(erro));
    aviso.hidden = false;
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(function () { aviso.hidden = true; }, erro ? 6000 : 3500);
  }

  function erroNaJanela(texto) {
    const aberta = document.querySelector('dialog[open]');
    if (!aberta) {
      mostrarAviso(texto, true);
      return;
    }
    let caixa = aberta.querySelector('.janela-erro');
    if (!caixa) {
      caixa = document.createElement('p');
      caixa.className = 'janela-erro';
      caixa.setAttribute('role', 'alert');
      const acoes = aberta.querySelector('.janela-acoes');
      acoes.parentNode.insertBefore(caixa, acoes);
    }
    caixa.textContent = texto;
  }

  // ---------- Janelas ----------
  function abrir(id) {
    const janela = document.getElementById(id);
    if (!janela) return;
    const caixa = janela.querySelector('.janela-erro');
    if (caixa) caixa.remove();
    if (typeof janela.showModal === 'function') janela.showModal();
    else janela.setAttribute('open', '');
  }

  function fechar(id) {
    const janela = document.getElementById(id);
    if (!janela) return;
    if (typeof janela.close === 'function') janela.close();
    else janela.removeAttribute('open');
  }

  // ---------- Navegação e desenho ----------
  function paginaDaUrl() {
    const nome = String(location.pathname || '/').replace(/^\/+|\/+$/g, '').split('/')[0];
    return PAGINAS[nome] ? nome : 'painel';
  }

  function irPara(pagina, gravarUrl) {
    if (!PAGINAS[pagina]) pagina = 'painel';
    paginaAtual = pagina;
    if (gravarUrl !== false) {
      const caminho = pagina === 'painel' ? '/' : '/' + pagina;
      if (location.pathname !== caminho) {
        try { history.pushState({ pagina: pagina }, '', caminho); } catch (e) { /* sem histórico */ }
      }
    }
    desenhar();
  }

  function blocoDeErro() {
    return '<div class="cartao">' +
      UI.vazio('Não foi possível ler os dados', estado.erro) +
      '<div class="janela-acoes"><button class="btn btn-neutro" data-acao="recarregar">Tentar de novo</button></div>' +
      '</div>';
  }

  function desenhar() {
    const nome = PAGINAS[paginaAtual];
    titulo.textContent = nome;
    document.title = nome + ' — Controle de Ferramentas';
    if (estado.carregando) {
      conteudo.innerHTML = '<p class="carregando">Carregando…</p>';
      document.getElementById('status-conexao').textContent = 'Verificando conexão…';
      document.getElementById('resumo-armario').textContent = '—';
    } else {
      conteudo.innerHTML = estado.erro ? blocoDeErro() : UI[paginaAtual]();
      UI.atualizarChrome(paginaAtual);
    }
    document.querySelectorAll('[data-pagina]').forEach(function (botao) {
      botao.classList.toggle('ativo', botao.dataset.pagina === paginaAtual);
    });
  }

  function redesenharComFoco(id) {
    const anterior = document.getElementById(id);
    const posicao = anterior && typeof anterior.selectionStart === 'number' ? anterior.selectionStart : null;
    desenhar();
    const novo = document.getElementById(id);
    if (!novo) return;
    novo.focus();
    if (posicao !== null && novo.setSelectionRange) {
      try { novo.setSelectionRange(posicao, posicao); } catch (e) { /* campo sem cursor */ }
    }
  }

  // ---------- Abertura das janelas ----------
  // Caixas de busca da janela de saída: a lupa fica dentro do próprio campo
  // e as opções aparecem à medida que o texto é digitado.
  let saidaDisponiveis = [];

  function semAcento(texto) {
    return String(texto == null ? '' : texto)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function montarBusca(cfg) {
    const campo = document.getElementById(cfg.campo);
    const oculto = document.getElementById(cfg.oculto);
    const lista = document.getElementById(cfg.lista);
    const dica = cfg.dica ? document.getElementById(cfg.dica) : null;
    if (!campo || !oculto || !lista) return null;
    let itens = [];
    let ativo = -1;

    function selecionado() {
      return cfg.itens().find(function (item) { return String(item.id) === String(oculto.value); }) || null;
    }

    function filtrar() {
      const atual = selecionado();
      const digitado = campo.value.trim();
      // Com uma opção já escolhida, o campo mostra o nome dela: a lista volta
      // a trazer todas as opções em vez de filtrar pelo próprio nome.
      const termo = atual && campo.value === cfg.rotulo(atual) ? '' : semAcento(digitado);
      itens = cfg.itens().filter(function (item) {
        return !termo || semAcento(cfg.texto(item)).indexOf(termo) >= 0;
      });
      ativo = -1;
      return itens;
    }

    function desenharLista() {
      if (!itens.length) {
        lista.innerHTML = '<li class="opcao-vazia">Nenhuma opção encontrada</li>';
      } else {
        lista.innerHTML = itens.map(function (item, indice) {
          const marcado = String(item.id) === String(oculto.value);
          return '<li role="option" data-indice="' + indice + '"' +
            (indice === ativo ? ' class="ativo"' : '') +
            ' aria-selected="' + (marcado ? 'true' : 'false') + '">' +
            UI.esc(cfg.rotulo(item)) + '</li>';
        }).join('');
      }
      lista.hidden = false;
      campo.setAttribute('aria-expanded', 'true');
      if (dica) {
        dica.textContent = itens.length
          ? itens.length + (itens.length === 1 ? ' opção' : ' opções')
          : 'Nenhuma opção para “' + campo.value.trim() + '”.';
      }
    }

    function fecharLista() {
      lista.hidden = true;
      campo.setAttribute('aria-expanded', 'false');
      ativo = -1;
    }

    function escolher(indice) {
      const item = itens[indice];
      if (!item) return;
      oculto.value = item.id;
      campo.value = cfg.rotulo(item);
      fecharLista();
      if (dica) dica.textContent = '';
    }

    function limpar() {
      campo.value = '';
      oculto.value = '';
      itens = [];
      ativo = -1;
      fecharLista();
      if (dica) dica.textContent = '';
    }

    function definir(id) {
      const item = cfg.itens().find(function (x) { return String(x.id) === String(id); });
      limpar();
      if (item) {
        oculto.value = item.id;
        campo.value = cfg.rotulo(item);
      }
    }

    campo.addEventListener('input', function () {
      const atual = selecionado();
      if (atual && campo.value !== cfg.rotulo(atual)) oculto.value = '';
      // A lista só aparece com algo digitado; campo vazio não abre opções.
      if (!campo.value.trim()) {
        itens = [];
        ativo = -1;
        fecharLista();
        if (dica) dica.textContent = '';
        return;
      }
      filtrar();
      desenharLista();
    });
    // Clicar no campo (ou abrir a janela) não mostra a lista: só a digitação mostra.
    campo.addEventListener('focus', function () {
      itens = [];
      fecharLista();
      if (dica) dica.textContent = '';
    });
    campo.addEventListener('blur', function () { setTimeout(fecharLista, 150); });
    campo.addEventListener('keydown', function (evento) {
      if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
        evento.preventDefault();
        if (lista.hidden) { filtrar(); desenharLista(); }
        if (!itens.length) return;
        ativo = evento.key === 'ArrowDown'
          ? (ativo + 1) % itens.length
          : (ativo - 1 + itens.length) % itens.length;
        desenharLista();
      } else if (evento.key === 'Enter') {
        if (!lista.hidden && ativo >= 0) { evento.preventDefault(); escolher(ativo); }
      } else if (evento.key === 'Escape') {
        fecharLista();
      }
    });
    lista.addEventListener('mousedown', function (evento) { evento.preventDefault(); });
    lista.addEventListener('click', function (evento) {
      const opcao = evento.target.closest('[data-indice]');
      if (opcao) escolher(Number(opcao.dataset.indice));
    });

    return { definir: definir, limpar: limpar, campo: campo };
  }

  const buscaFerramenta = montarBusca({
    campo: 'saida-ferramenta-busca',
    oculto: 'saida-ferramenta',
    lista: 'saida-ferramenta-opcoes',
    dica: 'saida-busca-dica',
    itens: function () { return saidaDisponiveis; },
    rotulo: function (f) { return f.nome + ' — ' + f.codigo; },
    texto: function (f) { return [f.nome, f.codigo, f.categoria, f.local].join(' '); },
  });

  const buscaMecanico = montarBusca({
    campo: 'saida-mecanico-busca',
    oculto: 'saida-mecanico',
    lista: 'saida-mecanico-opcoes',
    itens: function () { return estado.mecanicos; },
    rotulo: function (m) { return m.nome; },
    texto: function (m) { return [m.nome, m.matricula, m.setor].join(' '); },
  });

  function abrirSaida(ferramentaId) {
    const disponiveis = estado.ferramentas.filter(function (f) { return !App.movimentoAberto(f.id); });
    if (!disponiveis.length) {
      mostrarAviso('Não há ferramenta disponível para emprestar.', true);
      return;
    }
    if (!estado.mecanicos.length) {
      mostrarAviso('Cadastre um mecânico antes de registrar uma saída.', true);
      return;
    }
    const form = document.getElementById('form-saida');
    form.reset();
    saidaDisponiveis = disponiveis;
    buscaFerramenta.definir(ferramentaId);
    buscaMecanico.limpar();
    abrir('dlg-saida');
    buscaFerramenta.campo.focus();
  }

  function abrirDevolucao(movimentacaoId) {
    const mov = estado.movimentacoes.find(function (m) { return m.id === movimentacaoId; });
    if (!mov) return;
    const f = App.ferramenta(mov.ferramenta_id) || {};
    const mec = App.mecanico(mov.mecanico_id) || {};
    const form = document.getElementById('form-devolucao');
    form.reset();
    form.elements.movimentacao_id.value = mov.id;
    document.getElementById('devolucao-resumo').textContent =
      (f.nome || 'Ferramenta') + ' — ' + (mec.nome || 'Mecânico') + ' · saída em ' + UI.dataHora(mov.saida);
    abrir('dlg-devolucao');
  }

  // Abre a janela de ferramenta: sem id, cadastro novo; com id, edição.
  function abrirFerramenta(ferramentaId) {
    const form = document.getElementById('form-ferramenta');
    form.reset();
    const f = ferramentaId ? App.ferramenta(ferramentaId) : null;
    document.getElementById('ferramenta-titulo').textContent = f ? 'Editar ferramenta' : 'Nova ferramenta';
    document.getElementById('ferramenta-salvar').textContent = f ? 'Salvar alterações' : 'Cadastrar';
    if (f) {
      form.elements.id.value = f.id;
      form.elements.nome.value = f.nome || '';
      form.elements.codigo.value = f.codigo || '';
      form.elements.categoria.value = f.categoria || '';
      form.elements.local.value = f.local || '';
    }
    abrir('dlg-ferramenta');
  }

  function abrirHistorico(ferramentaId) {
    const dados = UI.historicoDaFerramenta(ferramentaId);
    document.getElementById('historico-titulo').textContent = dados.titulo;
    document.getElementById('historico-lista').innerHTML = dados.html;
    abrir('dlg-historico');
  }

  // ---------- Gravação ----------
  // Leva a tela até a ferramenta recém-cadastrada e destaca seu cartão.
  function destacarFerramenta(id) {
    const cartao = Array.prototype.find.call(
      document.querySelectorAll('[data-ferramenta-id]'),
      function (item) { return String(item.dataset.ferramentaId) === String(id); }
    );
    if (!cartao) return;
    cartao.classList.add('recem-cadastrada');
    cartao.scrollIntoView({ block: 'center', behavior: 'smooth' });
    cartao.focus({ preventScroll: true });
  }

  async function salvar(form, acao, idJanela, mensagem, depois) {
    const botoes = form.querySelectorAll('button');
    const principal = form.querySelector('button[type="submit"]');
    const textoOriginal = principal ? principal.textContent : '';
    form.dataset.enviando = '1';
    botoes.forEach(function (botao) { botao.disabled = true; });
    // O clique precisa ter resposta visível na hora: enquanto o banco não
    // responde, o botão mostra que o envio está em andamento.
    if (principal) principal.textContent = 'Gravando…';
    // Se o banco não responder, o envio não pode ficar travado para sempre:
    // os botões voltariam desabilitados e o clique pareceria não fazer nada.
    const envio = Promise.resolve().then(acao);
    envio.catch(function () {});
    const limite = new Promise(function (_, rejeitar) {
      setTimeout(function () {
        rejeitar(new Error('O banco de dados não respondeu a tempo. Confira a lista antes de tentar de novo.'));
      }, 20000);
    });
    try {
      const resultado = await Promise.race([envio, limite]);
      fechar(idJanela);
      desenhar();
      if (depois) depois(resultado);
      mostrarAviso(mensagem);
    } catch (e) {
      erroNaJanela((e && e.message) || 'Não foi possível gravar.');
    } finally {
      delete form.dataset.enviando;
      botoes.forEach(function (botao) { botao.disabled = false; });
      if (principal) principal.textContent = textoOriginal;
    }
  }

  function jaExiste(lista, campo, valor) {
    const alvo = valor.toLowerCase();
    return lista.some(function (item) { return String(item[campo] || '').toLowerCase() === alvo; });
  }

  // Rede de segurança do clique nos botões de envio: se o navegador não
  // disparar o envio (campo obrigatório vazio ou botão fora do formulário),
  // o motivo aparece dentro da janela em vez de nada acontecer.
  document.addEventListener('click', function (evento) {
    const alvo = evento.target;
    const clicado = alvo && alvo.closest ? alvo.closest('button') : null;
    if (!clicado || clicado.disabled) return;
    // Só entram aqui os botões de envio: cancelar e fechar não podem
    // disparar o formulário.
    if (clicado.type === 'button' || clicado.type === 'reset' || clicado.hasAttribute('data-fechar')) return;
    const botao = clicado;
    let form = botao.form;
    if (!form) {
      const janela = botao.closest('dialog');
      form = janela ? janela.querySelector('form') : null;
      if (!form) return;
      evento.preventDefault();
      if (typeof form.requestSubmit === 'function') form.requestSubmit(botao);
      else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      return;
    }
    if (!form.checkValidity()) {
      evento.preventDefault();
      erroNaJanela('Preencha os campos obrigatórios antes de continuar.');
      if (typeof form.reportValidity === 'function') form.reportValidity();
      return;
    }
    // Se o navegador não disparar o envio logo após o clique, o próprio clique
    // faz o envio: sem isto a janela ficaria aberta sem nada acontecer.
    form.dataset.cliquePendente = '1';
    setTimeout(function () {
      if (form.dataset.cliquePendente !== '1') return;
      delete form.dataset.cliquePendente;
      if (form.dataset.enviando === '1') return;
      // Um aviso antigo não pode impedir uma nova tentativa.
      const antigo = form.querySelector('.janela-erro');
      if (antigo) antigo.remove();
      try {
        if (typeof form.requestSubmit === 'function') form.requestSubmit(botao);
        else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      } catch (e) {
        form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      }
    }, 0);
  });

  document.addEventListener('submit', function (evento) {
    const form = evento.target;
    // O nome do formulário vem do atributo, não de form.id: na janela de
    // ferramenta existe um campo oculto chamado "id", e esse campo sombreia a
    // propriedade id do formulário (form.id devolveria o próprio campo).
    const idForm = form && typeof form.getAttribute === 'function' ? form.getAttribute('id') : '';
    if (!idForm) return;
    // Impede o fechamento automático da janela antes de tratar o envio:
    // sem isto, qualquer falha inesperada fecharia a janela sem mensagem alguma.
    evento.preventDefault();
    delete form.dataset.cliquePendente;
    if (form.dataset.enviando === '1') return;
    const dados = new FormData(form);
    const texto = function (nome) { return String(dados.get(nome) || '').trim(); };

    if (idForm === 'form-saida') {
      evento.preventDefault();
      salvar(form, function () {
        if (!texto('ferramenta_id') || !texto('mecanico_id')) throw new Error('Escolha a ferramenta e o mecânico.');
        return App.registrarSaida(texto('ferramenta_id'), texto('mecanico_id'), texto('observacao'));
      }, 'dlg-saida', 'Saída registrada.');
    } else if (idForm === 'form-devolucao') {
      evento.preventDefault();
      salvar(form, function () {
        return App.registrarDevolucao(texto('movimentacao_id'), texto('observacao'));
      }, 'dlg-devolucao', 'Devolução registrada.');
    } else if (idForm === 'form-ferramenta') {
      evento.preventDefault();
      const editando = texto('id');
      const dadosFerramenta = {
        nome: texto('nome'),
        codigo: texto('codigo'),
        categoria: texto('categoria'),
        local: texto('local'),
      };
      salvar(form, async function () {
        if (!dadosFerramenta.nome || !dadosFerramenta.codigo) throw new Error('Informe o nome e o código da ferramenta.');
        const outras = estado.ferramentas.filter(function (f) { return f.id !== editando; });
        if (jaExiste(outras, 'codigo', dadosFerramenta.codigo)) throw new Error('Já existe uma ferramenta com este código.');
        if (editando) return App.atualizar('ferramentas', editando, dadosFerramenta);
        const criada = await App.criar('ferramentas', dadosFerramenta);
        const naLista = function () {
          return estado.ferramentas.some(function (f) { return String(f.id) === String(criada.id); });
        };
        // Se o registro não entrou no estado, relê do banco antes de desenhar,
        // para que lista e contagem mostrem o que foi realmente gravado.
        if (!naLista()) await App.carregar();
        if (!naLista()) {
          throw new Error('A ferramenta foi enviada, mas não voltou na leitura do banco. Atualize a página para conferir.');
        }
        // Um filtro antigo não pode esconder um cadastro que acabou de ser feito.
        UI.filtros.busca = '';
        UI.filtros.situacao = 'todas';
        // A ferramenta nova precisa ficar na página que está sendo mostrada,
        // senão o destaque dela não encontraria o cartão.
        const posicao = estado.ferramentas.findIndex(function (f) { return String(f.id) === String(criada.id); });
        UI.filtros.paginaFerramentas = posicao >= 0 ? Math.floor(posicao / 20) + 1 : 1;
        return criada;
      }, 'dlg-ferramenta', editando ? 'Ferramenta atualizada.' : 'Ferramenta cadastrada.',
      editando ? null : function (criada) { destacarFerramenta(criada.id); });
    } else if (idForm === 'form-mecanico') {
      evento.preventDefault();
      salvar(form, function () {
        if (!texto('nome') || !texto('matricula')) throw new Error('Informe o nome e a matrícula do mecânico.');
        if (jaExiste(estado.mecanicos, 'matricula', texto('matricula'))) throw new Error('Já existe um mecânico com esta matrícula.');
        return App.criar('mecanicos', {
          nome: texto('nome'),
          matricula: texto('matricula'),
          setor: texto('setor'),
        });
      }, 'dlg-mecanico', 'Mecânico cadastrado.');
    } else {
      // Um formulário desconhecido não pode falhar em silêncio.
      erroNaJanela('Formulário não reconhecido (' + idForm + '). Atualize a página e tente de novo.');
    }
  });

  // ---------- Busca do histórico ----------
  // Campos de busca de ferramenta e de mecânico na tela de Histórico: a lupa
  // fica dentro da caixa, as opções aparecem à medida que o texto é digitado e
  // a lista de movimentações é atualizada sem recarregar a página.
  const HISTORICO = {
    ferramenta: {
      itens: function () { return estado.ferramentas; },
      rotulo: function (f) { return f.nome + ' — ' + f.codigo; },
      texto: function (f) { return [f.nome, f.codigo, f.categoria, f.local].join(' '); },
    },
    mecanico: {
      itens: function () { return estado.mecanicos; },
      rotulo: function (m) { return m.nome; },
      texto: function (m) { return [m.nome, m.matricula, m.setor].join(' '); },
    },
  };
  const historicoAtivo = { ferramenta: -1, mecanico: -1 };

  function campoHistorico(tipo) { return document.getElementById('hist-' + tipo + '-busca'); }
  function listaHistorico(tipo) { return document.getElementById('hist-' + tipo + '-opcoes'); }

  function selecionadoHistorico(tipo) {
    const id = UI.filtros[tipo];
    return HISTORICO[tipo].itens().find(function (item) { return String(item.id) === String(id); }) || null;
  }

  function opcoesHistorico(tipo) {
    const cfg = HISTORICO[tipo];
    const campo = campoHistorico(tipo);
    const atual = selecionadoHistorico(tipo);
    const digitado = campo ? campo.value.trim() : '';
    // Com uma opção já escolhida, o campo mostra o nome dela: a lista volta
    // a trazer todas as opções em vez de filtrar pelo próprio nome.
    const termo = atual && campo && campo.value === cfg.rotulo(atual) ? '' : semAcento(digitado);
    return cfg.itens().filter(function (item) {
      return !termo || semAcento(cfg.texto(item)).indexOf(termo) >= 0;
    });
  }

  function desenharOpcoesHistorico(tipo) {
    const campo = campoHistorico(tipo);
    const lista = listaHistorico(tipo);
    if (!campo || !lista) return;
    const itens = opcoesHistorico(tipo);
    lista.innerHTML = itens.length
      ? itens.map(function (item, indice) {
          const marcado = String(item.id) === String(UI.filtros[tipo]);
          return '<li role="option" data-opcao-historico="' + tipo + '" data-id="' + UI.esc(item.id) + '"' +
            (indice === historicoAtivo[tipo] ? ' class="ativo"' : '') +
            ' aria-selected="' + (marcado ? 'true' : 'false') + '">' + UI.esc(HISTORICO[tipo].rotulo(item)) + '</li>';
        }).join('')
      : '<li class="opcao-vazia">Nenhuma opção encontrada</li>';
    lista.hidden = false;
    campo.setAttribute('aria-expanded', 'true');
  }

  function fecharOpcoesHistorico(tipo) {
    const campo = campoHistorico(tipo);
    const lista = listaHistorico(tipo);
    if (lista) lista.hidden = true;
    if (campo) campo.setAttribute('aria-expanded', 'false');
    historicoAtivo[tipo] = -1;
  }

  function atualizarResultadosHistorico() {
    const caixa = document.getElementById('historico-resultados');
    if (caixa) caixa.innerHTML = UI.historicoResultados();
  }

  function escolherHistorico(tipo, id) {
    const item = HISTORICO[tipo].itens().find(function (x) { return String(x.id) === String(id); });
    const campo = campoHistorico(tipo);
    if (!item || !campo) return;
    UI.filtros[tipo] = item.id;
    UI.filtros[tipo + 'Texto'] = HISTORICO[tipo].rotulo(item);
    campo.value = UI.filtros[tipo + 'Texto'];
    fecharOpcoesHistorico(tipo);
    atualizarResultadosHistorico();
  }

  function tipoDoCampoHistorico(id) {
    if (id === 'hist-ferramenta-busca') return 'ferramenta';
    if (id === 'hist-mecanico-busca') return 'mecanico';
    return '';
  }

  function limparFiltrosHistorico() {
    const f = UI.filtros;
    f.ferramenta = '';
    f.mecanico = '';
    f.ferramentaTexto = '';
    f.mecanicoTexto = '';
    f.data = '';
    f.situacaoHistorico = 'todas';
    desenhar();
  }

  // ---------- Cliques, digitação e filtros ----------
  document.addEventListener('click', function (evento) {
    const alvo = evento.target.closest('[data-pagina], [data-acao], [data-fechar]');
    if (!alvo) return;

    if (alvo.hasAttribute('data-pagina')) {
      irPara(alvo.dataset.pagina);
      return;
    }
    if (alvo.hasAttribute('data-fechar')) {
      const janela = alvo.closest('dialog');
      if (janela) janela.close();
      return;
    }

    const acao = alvo.dataset.acao;
    const id = alvo.dataset.id;
    if (acao === 'abrir-saida' || acao === 'emprestar') {
      abrirSaida(id);
    } else if (acao === 'devolver') {
      abrirDevolucao(id);
    } else if (acao === 'historico-ferramenta') {
      abrirHistorico(id);
    } else if (acao === 'nova-ferramenta') {
      abrirFerramenta();
    } else if (acao === 'editar-ferramenta') {
      abrirFerramenta(id);
    } else if (acao === 'novo-mecanico') {
      document.getElementById('form-mecanico').reset();
      abrir('dlg-mecanico');
    } else if (acao === 'filtrar-situacao') {
      UI.filtros.situacao = alvo.dataset.valor;
      UI.filtros.paginaFerramentas = 1;
      desenhar();
    } else if (acao === 'pagina-ferramentas') {
      if (alvo.disabled) return;
      UI.filtros.paginaFerramentas = Number(alvo.dataset.valor) || 1;
      desenhar();
      // Ao trocar de página, a lista volta para o topo para os cartões não
      // ficarem fora da tela.
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    } else if (acao === 'limpar-filtros-historico') {
      limparFiltrosHistorico();
    } else if (acao === 'recarregar') {
      iniciar();
    }
  });

  document.addEventListener('input', function (evento) {
    const id = evento.target.id;
    const tipo = tipoDoCampoHistorico(id);
    if (tipo) {
      UI.filtros[tipo + 'Texto'] = evento.target.value;
      const atual = selecionadoHistorico(tipo);
      if (atual && evento.target.value !== HISTORICO[tipo].rotulo(atual)) UI.filtros[tipo] = '';
      historicoAtivo[tipo] = -1;
      desenharOpcoesHistorico(tipo);
      atualizarResultadosHistorico();
      return;
    }
    if (id === 'busca-ferramentas') {
      UI.filtros.busca = evento.target.value;
      UI.filtros.paginaFerramentas = 1;
      redesenharComFoco('busca-ferramentas');
    }
  });

  // Opções da busca do histórico: abrir ao focar, fechar ao sair e escolher
  // pelo clique ou pelo teclado.
  document.addEventListener('focusin', function (evento) {
    const tipo = tipoDoCampoHistorico(evento.target.id);
    if (tipo) desenharOpcoesHistorico(tipo);
  });

  document.addEventListener('focusout', function (evento) {
    const tipo = tipoDoCampoHistorico(evento.target.id);
    if (tipo) setTimeout(function () { fecharOpcoesHistorico(tipo); }, 150);
  });

  document.addEventListener('mousedown', function (evento) {
    const lista = evento.target.closest ? evento.target.closest('#hist-ferramenta-opcoes, #hist-mecanico-opcoes') : null;
    if (lista) evento.preventDefault();
  });

  document.addEventListener('click', function (evento) {
    const opcao = evento.target.closest ? evento.target.closest('[data-opcao-historico]') : null;
    if (opcao) escolherHistorico(opcao.dataset.opcaoHistorico, opcao.dataset.id);
  });

  document.addEventListener('keydown', function (evento) {
    const tipo = tipoDoCampoHistorico(evento.target.id);
    if (!tipo) return;
    const itens = opcoesHistorico(tipo);
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      if (!itens.length) return;
      const atual = historicoAtivo[tipo];
      historicoAtivo[tipo] = evento.key === 'ArrowDown'
        ? (atual + 1) % itens.length
        : (atual - 1 + itens.length) % itens.length;
      desenharOpcoesHistorico(tipo);
    } else if (evento.key === 'Enter') {
      const item = itens[historicoAtivo[tipo]];
      if (item) {
        evento.preventDefault();
        escolherHistorico(tipo, item.id);
      }
    } else if (evento.key === 'Escape') {
      fecharOpcoesHistorico(tipo);
    }
  });

  document.addEventListener('change', function (evento) {
    const id = evento.target.id;
    if (id === 'filtro-data-historico') {
      UI.filtros.data = evento.target.value || '';
    } else if (id === 'filtro-situacao-historico') {
      UI.filtros.situacaoHistorico = evento.target.value;
    } else {
      return;
    }
    atualizarResultadosHistorico();
  });

  window.addEventListener('popstate', function () {
    irPara(paginaDaUrl(), false);
  });

  // ---------- Início ----------
  async function iniciar() {
    desenhar();
    await App.carregar();
    desenhar();
  }

  irPara(paginaDaUrl(), false);
  iniciar();
})();

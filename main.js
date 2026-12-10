// Ligação entre o menu, as telas e os dados.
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
  // Ferramentas disponíveis na janela de saída e busca por texto.
  let saidaDisponiveis = [];

  function semAcento(texto) {
    return String(texto == null ? '' : texto)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  // Monta a lista de ferramentas conforme o texto digitado na busca.
  // Sem argumento, mantém a ferramenta já escolhida se ela continuar na lista.
  function filtrarFerramentasSaida(preferido) {
    const campo = document.getElementById('saida-busca');
    const select = document.getElementById('saida-ferramenta');
    const dica = document.getElementById('saida-busca-dica');
    if (!campo || !select || !dica) return;
    const digitado = campo.value.trim();
    const termo = semAcento(digitado);
    const filtradas = termo
      ? saidaDisponiveis.filter(function (f) {
          return semAcento([f.nome, f.codigo, f.categoria, f.local].join(' ')).indexOf(termo) >= 0;
        })
      : saidaDisponiveis;

    if (!filtradas.length) {
      select.innerHTML = '<option value="" selected disabled>Nenhuma ferramenta encontrada</option>';
      dica.textContent = 'Nenhuma ferramenta disponível para “' + digitado + '”.';
      return;
    }

    const atual = preferido !== undefined ? preferido : select.value;
    const manter = filtradas.find(function (f) { return String(f.id) === String(atual); });
    select.innerHTML = UI.opcoes(
      filtradas,
      manter ? manter.id : filtradas[0].id,
      function (f) { return f.nome + ' — ' + f.codigo; }
    );
    dica.textContent = termo
      ? filtradas.length + (filtradas.length === 1 ? ' ferramenta encontrada' : ' ferramentas encontradas')
      : saidaDisponiveis.length + (saidaDisponiveis.length === 1 ? ' ferramenta disponível' : ' ferramentas disponíveis');
  }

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
    document.getElementById('saida-busca').value = '';
    filtrarFerramentasSaida(ferramentaId);
    document.getElementById('saida-mecanico').innerHTML = UI.opcoes(
      estado.mecanicos,
      estado.mecanicos[0].id,
      function (m) { return m.nome; }
    );
    abrir('dlg-saida');
    document.getElementById('saida-busca').focus();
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
      desenhar();
    } else if (acao === 'recarregar') {
      iniciar();
    }
  });

  document.addEventListener('input', function (evento) {
    if (evento.target.id === 'saida-busca') {
      filtrarFerramentasSaida();
    } else if (evento.target.id === 'busca-ferramentas') {
      UI.filtros.busca = evento.target.value;
      redesenharComFoco('busca-ferramentas');
    }
  });

  document.addEventListener('change', function (evento) {
    const id = evento.target.id;
    if (id === 'filtro-ferramenta') {
      UI.filtros.ferramenta = evento.target.value;
    } else if (id === 'filtro-mecanico') {
      UI.filtros.mecanico = evento.target.value;
    } else if (id === 'filtro-situacao-historico') {
      UI.filtros.situacaoHistorico = evento.target.value;
    } else {
      return;
    }
    redesenharComFoco(id);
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

/// Utilidades e desenho das telas.
(function () {
  const App = window.App;
  const estado = App.estado;

  const filtros = {
    busca: '',
    situacao: 'todas',
    ferramenta: '',
    mecanico: '',
    ferramentaTexto: '',
    mecanicoTexto: '',
    data: '',
    situacaoHistorico: 'todas',
    paginaFerramentas: 1,
  };

  function esc(valor) {
    return String(valor == null ? '' : valor)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function dataHora(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  function duracao(inicio, fim) {
    const ms = (fim ? new Date(fim) : new Date()) - new Date(inicio);
    const minutos = Math.max(0, Math.floor(ms / 60000));
    if (minutos < 60) return minutos + ' min';
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return horas + ' h' + (minutos % 60 ? ' ' + (minutos % 60) + ' min' : '');
    return Math.floor(horas / 24) + ' d ' + (horas % 24) + ' h';
  }

  function iniciais(nome) {
    const partes = String(nome || '').trim().split(/\s+/).filter(Boolean);
    if (!partes.length) return '?';
    return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
  }

  function hoje() {
    return new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function semAcento(texto) {
    return String(texto == null ? '' : texto)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  // Dia local (aaaa-mm-dd) de um horário gravado, para comparar com a data escolhida.
  function diaLocal(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mes + '-' + dia;
  }

  const LUPA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>';

  function vazio(titulo, texto) {
    return '<div class="vazio"><strong>' + esc(titulo) + '</strong>' + esc(texto) + '</div>';
  }

  function seloSituacao(aberto) {
    return aberto
      ? '<span class="selo selo-vermelho">Em uso</span>'
      : '<span class="selo selo-verde">Disponível</span>';
  }

  function opcoes(lista, selecionado, rotulo) {
    return lista
      .map(function (item) {
        return '<option value="' + esc(item.id) + '"' + (item.id === selecionado ? ' selected' : '') + '>' + esc(rotulo(item)) + '</option>';
      })
      .join('');
  }

  // ---------- Painel ----------
  function painel() {
    const abertos = App.emUsoAgora();
    const inicioHoje = new Date();
    inicioHoje.setHours(0, 0, 0, 0);
    const saidasHoje = estado.movimentacoes.filter(function (m) {
      return new Date(m.saida) >= inicioHoje;
    }).length;
    const total = estado.ferramentas.length;

    const indicadores = [
      { titulo: 'Ferramentas', numero: total, destaque: false },
      { titulo: 'Disponíveis', numero: total - abertos.length, destaque: false },
      { titulo: 'Em uso', numero: abertos.length, destaque: true },
      { titulo: 'Saídas hoje', numero: saidasHoje, destaque: false },
    ]
      .map(function (i) {
        return '<div class="cartao"><p class="cartao-titulo">' + i.titulo + '</p>' +
          '<p class="cartao-numero' + (i.destaque ? ' destaque' : '') + '">' + i.numero + '</p></div>';
      })
      .join('');

    const fora = abertos.length
      ? '<div class="lista">' + abertos.map(function (m) {
          const f = App.ferramenta(m.ferramenta_id) || {};
          const mec = App.mecanico(m.mecanico_id) || {};
          return '<div class="item">' +
            '<div class="item-lado" style="justify-content:flex-start">' +
              '<span class="iniciais">' + esc(iniciais(mec.nome)) + '</span>' +
              '<div class="item-info"><strong>' + esc(f.nome || 'Ferramenta removida') + '</strong>' +
              '<span class="linha-meta"><strong class="nome-destaque">' + esc(mec.nome || 'Mecânico removido') + '</strong> · ' + esc(f.codigo || '') + '</span></div>' +
            '</div>' +
            '<div class="item-lado"><span class="selo selo-borda">' + esc(duracao(m.saida)) + '</span>' +
            '<button class="btn btn-primario btn-pequeno" data-acao="devolver" data-id="' + esc(m.id) + '">Devolver</button></div>' +
          '</div>';
        }).join('') + '</div>'
      : vazio('Nenhuma ferramenta fora do armário', 'Todas as ferramentas estão disponíveis no momento.');

    const recentes = estado.movimentacoes.slice(0, 8);
    const linha = recentes.length
      ? '<div class="linha-tempo">' + recentes.map(function (m) {
          const f = App.ferramenta(m.ferramenta_id) || {};
          const mec = App.mecanico(m.mecanico_id) || {};
          return '<div class="evento' + (m.devolucao ? '' : ' aberto') + '"><span class="evento-ponto"></span><div>' +
            '<strong>' + esc(f.nome || 'Ferramenta removida') + ' — ' + esc(mec.nome || 'Mecânico removido') + '</strong>' +
            '<span>Saída em ' + esc(dataHora(m.saida)) +
            (m.devolucao ? ' · devolvida em ' + esc(dataHora(m.devolucao)) : ' · em uso') + '</span>' +
          '</div></div>';
        }).join('') + '</div>'
      : vazio('Sem movimentações', 'As saídas e devoluções aparecerão aqui.');

    return '<section class="grade-indicadores">' + indicadores + '</section>' +
      '<section class="grade-dupla">' +
        '<div class="cartao cartao-secao"><div class="cartao-cabecalho"><h3>Ferramentas em uso</h3>' +
          '<span class="selo selo-vermelho">' + abertos.length + '</span></div>' + fora + '</div>' +
        '<div class="cartao cartao-secao"><div class="cartao-cabecalho"><h3>Últimas movimentações</h3></div>' + linha + '</div>' +
      '</section>';
  }

  // ---------- Ferramentas ----------
  function ferramentas() {
    const busca = filtros.busca.trim().toLowerCase();
    const lista = estado.ferramentas.filter(function (f) {
      const aberto = Boolean(App.movimentoAberto(f.id));
      if (filtros.situacao === 'disponiveis' && aberto) return false;
      if (filtros.situacao === 'em-uso' && !aberto) return false;
      if (!busca) return true;
      return [f.nome, f.codigo, f.categoria, f.local].join(' ').toLowerCase().indexOf(busca) >= 0;
    });

    // Mostra no máximo 20 ferramentas por página, para a tela não ficar
    // com rolagem sem fim. O filtro continua valendo sobre a lista inteira.
    const POR_PAGINA = 20;
    const totalPaginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
    let pagina = Number(filtros.paginaFerramentas) || 1;
    if (pagina < 1) pagina = 1;
    if (pagina > totalPaginas) pagina = totalPaginas;
    filtros.paginaFerramentas = pagina;
    const inicio = (pagina - 1) * POR_PAGINA;
    const paginaLista = lista.slice(inicio, inicio + POR_PAGINA);

    const chips = [
      { id: 'todas', rotulo: 'Todas' },
      { id: 'disponiveis', rotulo: 'Disponíveis' },
      { id: 'em-uso', rotulo: 'Em uso' },
    ].map(function (c) {
      return '<button class="chip' + (filtros.situacao === c.id ? ' ativo' : '') + '" data-acao="filtrar-situacao" data-valor="' + c.id + '">' + c.rotulo + '</button>';
    }).join('');

    const topo = '<div class="barra-secao"><h2>Ferramentas cadastradas</h2>' +
      '<button class="btn btn-primario" data-acao="nova-ferramenta">Nova ferramenta</button></div>' +
      '<div class="filtros"><input type="search" id="busca-ferramentas" placeholder="Buscar por nome, código, categoria ou local" value="' + esc(filtros.busca) + '" />' +
      '<div class="grupo-chips">' + chips + '</div></div>';

    if (!estado.ferramentas.length) {
      return topo + '<div class="cartao">' + vazio('Nenhuma ferramenta cadastrada', 'Use o botão "Nova ferramenta" para cadastrar a primeira.') + '</div>';
    }
    if (!lista.length) {
      return topo + '<div class="cartao">' + vazio('Nenhuma ferramenta encontrada', 'Ajuste a busca ou o filtro de situação.') + '</div>';
    }

    const cartoes = paginaLista.map(function (f) {
      const aberto = App.movimentoAberto(f.id);
      const ultimo = App.ultimoMovimento(f.id);
      const mec = ultimo ? App.mecanico(ultimo.mecanico_id) : null;
      let bloco;
      if (aberto && mec) {
        bloco = '<div class="bloco-usuario em-uso"><span class="rotulo">Com agora</span><strong class="nome-destaque">' + esc(mec.nome) + '</strong>' +
          'desde ' + esc(dataHora(aberto.saida)) + '</div>';
      } else if (ultimo && mec) {
        bloco = '<div class="bloco-usuario"><span class="rotulo">Último usuário</span><strong>' + esc(mec.nome) + '</strong>' +
          esc(dataHora(ultimo.saida)) + ' → ' + esc(dataHora(ultimo.devolucao)) + '</div>';
      } else {
        bloco = '<div class="bloco-usuario"><span class="rotulo">Último usuário</span><strong>Nunca utilizada</strong></div>';
      }
      const acaoPrincipal = aberto
        ? '<button class="btn btn-primario btn-pequeno" data-acao="devolver" data-id="' + esc(aberto.id) + '">Devolver</button>'
        : '<button class="btn btn-primario btn-pequeno" data-acao="emprestar" data-id="' + esc(f.id) + '">Emprestar</button>';
      return '<article class="cartao" data-ferramenta-id="' + esc(f.id) + '" tabindex="-1"><div class="cartao-cabecalho"><div><h3>' + esc(f.nome) + '</h3>' +
        '<p class="linha-meta">' + esc(f.codigo) + (f.categoria ? ' · ' + esc(f.categoria) : '') + (f.local ? ' · ' + esc(f.local) : '') + '</p></div>' +
        seloSituacao(aberto) + '</div>' + bloco +
        '<div class="acoes">' + acaoPrincipal +
        '<button class="btn btn-neutro btn-pequeno" data-acao="editar-ferramenta" data-id="' + esc(f.id) + '">Editar</button>' +
        '<button class="btn btn-neutro btn-pequeno" data-acao="historico-ferramenta" data-id="' + esc(f.id) + '">Histórico</button></div></article>';
    }).join('');

    let paginacao = '';
    if (totalPaginas > 1) {
      const numeros = [];
      for (let n = 1; n <= totalPaginas; n++) {
        numeros.push('<button class="btn btn-pequeno ' + (n === pagina ? 'btn-primario' : 'btn-neutro') + '" data-acao="pagina-ferramentas" data-valor="' + n + '"' +
          (n === pagina ? ' aria-current="page"' : '') + '>' + n + '</button>');
      }
      paginacao = '<nav class="paginacao" aria-label="Paginação das ferramentas">' +
        '<span class="paginacao-info">Mostrando ' + (inicio + 1) + '–' + Math.min(inicio + POR_PAGINA, lista.length) +
        ' de ' + lista.length + ' ferramentas</span>' +
        '<button class="btn btn-neutro btn-pequeno" data-acao="pagina-ferramentas" data-valor="' + (pagina - 1) + '"' +
        (pagina <= 1 ? ' disabled' : '') + '>Anterior</button>' +
        numeros.join('') +
        '<button class="btn btn-neutro btn-pequeno" data-acao="pagina-ferramentas" data-valor="' + (pagina + 1) + '"' +
        (pagina >= totalPaginas ? ' disabled' : '') + '>Próxima</button>' +
        '</nav>';
    }

    return topo + '<section class="grade-cartoes">' + cartoes + '</section>' + paginacao;
  }

  window.UI = {
    filtros: filtros,
    esc: esc,
    dataHora: dataHora,
    duracao: duracao,
    iniciais: iniciais,
    hoje: hoje,
    vazio: vazio,
    opcoes: opcoes,
    seloSituacao: seloSituacao,
    painel: painel,
    ferramentas: ferramentas,
  };

  // ---------- Mecânicos ----------
  function mecanicos() {
    const topo = '<div class="barra-secao"><h2>Mecânicos cadastrados</h2>' +
      '<button class="btn btn-primario" data-acao="novo-mecanico">Novo mecânico</button></div>';

    if (!estado.mecanicos.length) {
      return topo + '<div class="cartao">' + vazio('Nenhum mecânico cadastrado', 'Use o botão "Novo mecânico" para cadastrar o primeiro.') + '</div>';
    }

    const cartoes = estado.mecanicos.map(function (m) {
      const comEle = App.emUsoAgora().filter(function (mov) { return mov.mecanico_id === m.id; });
      const lista = comEle.length
        ? comEle.map(function (mov) {
            const f = App.ferramenta(mov.ferramenta_id) || {};
            return '<div class="item"><div class="item-info"><strong>' + esc(f.nome || 'Ferramenta removida') + '</strong>' +
              '<span class="linha-meta">' + esc(f.codigo || '') + ' · ' + esc(duracao(mov.saida)) + '</span></div>' +
              '<button class="btn btn-primario btn-pequeno" data-acao="devolver" data-id="' + esc(mov.id) + '">Devolver</button></div>';
          }).join('')
        : '<p class="linha-meta">Nenhuma ferramenta com ele agora.</p>';
      return '<article class="cartao"><div class="cartao-cabecalho"><div class="item-lado" style="justify-content:flex-start">' +
        '<span class="iniciais">' + esc(UI.iniciais(m.nome)) + '</span>' +
        '<div class="item-info"><h3>' + esc(m.nome) + '</h3>' +
        '<p class="linha-meta">Matrícula ' + esc(m.matricula) + (m.setor ? ' · ' + esc(m.setor) : '') + '</p></div></div>' +
        '<span class="selo ' + (comEle.length ? 'selo-vermelho' : 'selo-borda') + '">' + comEle.length + ' em uso</span></div>' +
        '<div class="lista">' + lista + '</div></article>';
    }).join('');

    return topo + '<section class="grade-cartoes">' + cartoes + '</section>';
  }

  // ---------- Histórico ----------
  function linhaMovimentacao(m) {
    const f = App.ferramenta(m.ferramenta_id) || {};
    const mec = App.mecanico(m.mecanico_id) || {};
    const obs = [m.observacao_saida, m.observacao_devolucao].filter(Boolean).join(' · ');
    return '<div class="item"><div class="item-lado" style="justify-content:flex-start">' +
      '<span class="iniciais">' + esc(UI.iniciais(mec.nome)) + '</span>' +
      '<div class="item-info"><strong>' + esc(f.nome || 'Ferramenta removida') + '</strong>' +
      '<span class="linha-meta">' + esc(mec.nome || 'Mecânico removido') + ' · ' + esc(f.codigo || '') + '</span>' +
      '<span class="linha-meta">Saída ' + esc(UI.dataHora(m.saida)) + ' · Devolução ' + esc(UI.dataHora(m.devolucao)) + '</span>' +
      (obs ? '<span class="linha-meta">' + esc(obs) + '</span>' : '') + '</div></div>' +
      '<div class="item-lado"><span class="selo selo-borda">' + esc(UI.duracao(m.saida, m.devolucao)) + '</span>' +
      UI.seloSituacao(!m.devolucao) + '</div></div>';
  }

  function textoFerramenta(f) { return [f.nome, f.codigo, f.categoria, f.local].join(' '); }
  function textoMecanico(m) { return [m.nome, m.matricula, m.setor].join(' '); }

  // Movimentações que passam pela busca de ferramenta, de mecânico, pela data
  // e pela situação. Com uma opção escolhida na lista, vale o registro exato;
  // com texto solto, vale o que o texto encontrar no cadastro.
  function historicoFiltrado() {
    const f = UI.filtros;
    const termoFerramenta = semAcento(f.ferramentaTexto.trim());
    const termoMecanico = semAcento(f.mecanicoTexto.trim());
    return estado.movimentacoes.filter(function (m) {
      if (f.ferramenta && String(m.ferramenta_id) !== String(f.ferramenta)) return false;
      if (!f.ferramenta && termoFerramenta) {
        const ferr = App.ferramenta(m.ferramenta_id) || {};
        if (semAcento(textoFerramenta(ferr)).indexOf(termoFerramenta) < 0) return false;
      }
      if (f.mecanico && String(m.mecanico_id) !== String(f.mecanico)) return false;
      if (!f.mecanico && termoMecanico) {
        const mec = App.mecanico(m.mecanico_id) || {};
        if (semAcento(textoMecanico(mec)).indexOf(termoMecanico) < 0) return false;
      }
      if (f.data && diaLocal(m.saida) !== f.data && diaLocal(m.devolucao) !== f.data) return false;
      if (f.situacaoHistorico === 'abertas' && m.devolucao) return false;
      if (f.situacaoHistorico === 'encerradas' && !m.devolucao) return false;
      return true;
    });
  }

  function campoBuscaHistorico(tipo, rotulo, dica) {
    const f = UI.filtros;
    const lista = 'hist-' + tipo + '-opcoes';
    return '<label class="campo-filtro"><span class="campo-filtro-rotulo">' + esc(rotulo) + '</span>' +
      '<span class="caixa-busca"><span class="lupa" aria-hidden="true">' + LUPA + '</span>' +
      '<input type="text" id="hist-' + tipo + '-busca" placeholder="' + esc(dica) + '" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="' + lista + '" value="' + esc(f[tipo + 'Texto']) + '" /></span>' +
      '<ul class="opcoes" id="' + lista + '" role="listbox" hidden></ul></label>';
  }

  function historicoResultados() {
    if (!estado.movimentacoes.length) {
      return '<div class="cartao">' + UI.vazio('Sem movimentações', 'As saídas e devoluções aparecerão aqui.') + '</div>';
    }
    const lista = historicoFiltrado();
    if (!lista.length) {
      return '<div class="cartao">' + UI.vazio('Nenhum registro encontrado', 'Ajuste a busca, a data ou o filtro de situação.') + '</div>';
    }
    return '<p class="linha-meta resultado-contagem">' + lista.length + (lista.length === 1 ? ' registro encontrado' : ' registros encontrados') + '</p>' +
      '<div class="cartao"><div class="lista">' + lista.map(linhaMovimentacao).join('') + '</div></div>';
  }

  function historico() {
    const f = UI.filtros;

    const topo = '<div class="barra-secao"><h2>Movimentações</h2></div>' +
      '<div class="filtros filtros-historico">' +
      campoBuscaHistorico('ferramenta', 'Ferramenta', 'Buscar por nome, código, categoria ou local') +
      campoBuscaHistorico('mecanico', 'Mecânico', 'Buscar por nome, matrícula ou setor') +
      '<label class="campo-filtro"><span class="campo-filtro-rotulo">Data</span>' +
      '<input type="date" id="filtro-data-historico" aria-label="Filtrar por data" value="' + esc(f.data) + '" /></label>' +
      '<label class="campo-filtro"><span class="campo-filtro-rotulo">Situação</span>' +
      '<select id="filtro-situacao-historico" aria-label="Filtrar por situação">' +
      '<option value="todas"' + (f.situacaoHistorico === 'todas' ? ' selected' : '') + '>Todas as situações</option>' +
      '<option value="abertas"' + (f.situacaoHistorico === 'abertas' ? ' selected' : '') + '>Em uso</option>' +
      '<option value="encerradas"' + (f.situacaoHistorico === 'encerradas' ? ' selected' : '') + '>Devolvidas</option>' +
      '</select></label>' +
      '<button class="btn btn-neutro btn-pequeno" data-acao="limpar-filtros-historico">Limpar filtros</button></div>';

    return topo + '<div id="historico-resultados">' + historicoResultados() + '</div>';
  }

  function historicoDaFerramenta(ferramentaId) {
    const f = App.ferramenta(ferramentaId);
    const lista = estado.movimentacoes
      .filter(function (m) { return m.ferramenta_id === ferramentaId; })
      .sort(function (a, b) { return new Date(b.saida) - new Date(a.saida); });
    return {
      titulo: 'Histórico — ' + (f ? f.nome : 'Ferramenta'),
      html: lista.length
        ? '<div class="lista">' + lista.map(linhaMovimentacao).join('') + '</div>'
        : UI.vazio('Sem movimentações', 'Esta ferramenta ainda não foi emprestada.'),
    };
  }

  // ---------- Cabeçalho, menu e rodapé ----------
  function atualizarChrome(paginaAtual) {
    const abertos = App.emUsoAgora().length;
    const total = estado.ferramentas.length;
    document.getElementById('contador-uso').textContent = abertos;
    document.getElementById('selo-uso').textContent = abertos + ' em uso';
    document.getElementById('status-conexao').textContent = estado.erro
      ? 'Falha na conexão com o banco de dados'
      : estado.conectado
        ? 'Movimentações gravadas no banco de dados'
        : 'Sem banco configurado — dados salvos neste navegador';
    document.getElementById('resumo-armario').textContent =
      abertos + ' em uso agora · ' + (total - abertos) + ' disponíveis no armário';
    document.getElementById('data-hoje').textContent = UI.hoje();
    document.querySelectorAll('[data-pagina]').forEach(function (botao) {
      botao.classList.toggle('ativo', botao.dataset.pagina === paginaAtual);
    });
  }

  Object.assign(window.UI, {
    mecanicos: mecanicos,
    historico: historico,
    historicoResultados: historicoResultados,
    historicoDaFerramenta: historicoDaFerramenta,
    atualizarChrome: atualizarChrome,
  });
})();

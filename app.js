// Camada de dados: Supabase quando configurado, navegador como alternativa.
(function () {
  const cfg = window.CONFIG_SUPABASE || {};
  const urlDigitada = String(cfg.url || '').trim().replace(/\/+$/, '');
  const chave = String(cfg.chave || '').trim();
  // Endereço válido: precisa começar com http:// ou https://.
  const url = /^https?:\/\/\S+$/i.test(urlDigitada) ? urlDigitada : '';
  let erroConfig = '';
  if (urlDigitada && !url) {
    erroConfig = 'O endereço do banco está incompleto: ele deve começar com https://.';
  } else if (url && !chave) {
    erroConfig = 'Falta a chave pública do banco na configuração.';
  }
  const conectado = Boolean(url && chave);
  const CHAVE_LOCAL = 'oficina:dados:v1';

  const estado = {
    ferramentas: [],
    mecanicos: [],
    movimentacoes: [],
    carregando: true,
    erro: '',
    conectado: conectado,
  };

  function cabecalhos(extra) {
    return Object.assign(
      { apikey: chave, Authorization: 'Bearer ' + chave, 'Content-Type': 'application/json' },
      extra || {}
    );
  }

  async function erroDaResposta(resp) {
    let detalhe = '';
    try {
      const corpo = await resp.json();
      detalhe = corpo.message || corpo.hint || '';
    } catch (e) { /* resposta sem corpo legível */ }
    if (resp.status === 401 || resp.status === 403) {
      return 'O banco recusou o acesso (erro ' + resp.status + '). Verifique a chave pública e as permissões das tabelas.';
    }
    if (resp.status === 404) {
      return 'Tabela não encontrada no banco (erro 404). Confira se o esquema foi criado.';
    }
    return (detalhe ? detalhe + ' ' : '') + '(erro ' + resp.status + ')';
  }

  function mensagemDeFalha(e) {
    const texto = String((e && e.message) || '');
    if ((e && e.name === 'TypeError') || /fetch|network|failed/i.test(texto)) {
      return 'Não foi possível alcançar o banco de dados. Verifique a conexão com a internet e tente de novo.';
    }
    return texto || 'Não foi possível concluir a operação.';
  }

  // Na hora de gravar, uma falha de rede precisa aparecer em português e
  // explicada, nunca como o texto técnico do navegador ("Failed to fetch").
  function comMensagemAmigavel(operacao) {
    return Promise.resolve().then(operacao).catch(function (e) {
      throw new Error(mensagemDeFalha(e));
    });
  }

  // Lê a tabela inteira, em páginas, para que a lista nunca seja cortada
  // por um limite de linhas da API (não há teto de cadastros).
  async function listar(tabela, ordem) {
    const PAGINA = 1000;
    const todas = [];
    for (let inicio = 0; ; inicio += PAGINA) {
      const resp = await fetch(
        url + '/rest/v1/' + tabela + '?select=*&order=' + ordem +
          '&limit=' + PAGINA + '&offset=' + inicio,
        { headers: cabecalhos() }
      );
      if (!resp.ok) throw new Error(await erroDaResposta(resp));
      const lote = await resp.json();
      for (let i = 0; i < lote.length; i++) todas.push(lote[i]);
      if (lote.length < PAGINA) break;
    }
    return todas;
  }

  async function inserirRemoto(tabela, dados) {
    const resp = await fetch(url + '/rest/v1/' + tabela, {
      method: 'POST',
      headers: cabecalhos({ Prefer: 'return=representation' }),
      body: JSON.stringify(dados),
    });
    if (!resp.ok) throw new Error(await erroDaResposta(resp));
    const linhas = await resp.json();
    return linhas[0];
  }

  async function atualizarRemoto(tabela, id, dados) {
    const resp = await fetch(url + '/rest/v1/' + tabela + '?id=eq.' + encodeURIComponent(id), {
      method: 'PATCH',
      headers: cabecalhos({ Prefer: 'return=representation' }),
      body: JSON.stringify(dados),
    });
    if (!resp.ok) throw new Error(await erroDaResposta(resp));
    const linhas = await resp.json();
    return linhas[0];
  }

  // ---------- Modo local (sem banco) ----------
  function vazio() {
    return { ferramentas: [], mecanicos: [], movimentacoes: [] };
  }

  function lerLocal() {
    try {
      return Object.assign(vazio(), JSON.parse(localStorage.getItem(CHAVE_LOCAL)) || {});
    } catch (e) {
      return vazio();
    }
  }

  function gravarLocal() {
    localStorage.setItem(
      CHAVE_LOCAL,
      JSON.stringify({
        ferramentas: estado.ferramentas,
        mecanicos: estado.mecanicos,
        movimentacoes: estado.movimentacoes,
      })
    );
  }

  function novoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  }

  // ---------- Consultas ----------
  function movimentoAberto(ferramentaId) {
    return estado.movimentacoes.find(function (m) {
      return m.ferramenta_id === ferramentaId && !m.devolucao;
    });
  }

  function ultimoMovimento(ferramentaId) {
    return estado.movimentacoes
      .filter(function (m) { return m.ferramenta_id === ferramentaId; })
      .sort(function (a, b) { return new Date(b.saida) - new Date(a.saida); })[0];
  }

  function emUsoAgora() {
    return estado.movimentacoes.filter(function (m) { return !m.devolucao; });
  }

  // ---------- Operações ----------
  async function carregar() {
    estado.carregando = true;
    estado.erro = '';
    try {
      if (erroConfig) {
        throw new Error(erroConfig);
      }
      if (conectado) {
        const dados = await Promise.all([
          listar('ferramentas', 'nome'),
          listar('mecanicos', 'nome'),
          listar('movimentacoes', 'saida.desc'),
        ]);
        estado.ferramentas = dados[0];
        estado.mecanicos = dados[1];
        estado.movimentacoes = dados[2];
      } else {
        const local = lerLocal();
        estado.ferramentas = local.ferramentas;
        estado.mecanicos = local.mecanicos;
        estado.movimentacoes = local.movimentacoes;
      }
    } catch (e) {
      estado.erro = erroConfig || mensagemDeFalha(e);
    } finally {
      estado.carregando = false;
    }
  }

  async function criar(tabela, dados) {
    let linha;
    if (conectado) {
      linha = await inserirRemoto(tabela, dados);
      if (!linha || linha.id == null) {
        throw new Error('O banco não confirmou o cadastro. Tente novamente.');
      }
    } else {
      linha = Object.assign({ id: novoId(), criado_em: new Date().toISOString() }, dados);
    }
    // O registro novo entra no início para aparecer imediatamente na lista,
    // mesmo quando já existem muitos cadastros.
    // Evita duplicar o registro caso ele já esteja na lista em memória.
    const jaNaLista = estado[tabela].some(function (item) {
      return String(item.id) === String(linha.id);
    });
    if (!jaNaLista) estado[tabela].unshift(linha);
    if (!conectado) gravarLocal();
    return linha;
  }

  async function atualizar(tabela, id, dados) {
    const atual = estado[tabela].find(function (item) { return item.id === id; });
    if (!atual) throw new Error('Registro não encontrado.');
    if (conectado) {
      const linha = await atualizarRemoto(tabela, id, dados);
      Object.assign(atual, linha || dados);
    } else {
      Object.assign(atual, dados);
      gravarLocal();
    }
    return atual;
  }

  async function registrarSaida(ferramentaId, mecanicoId, observacao) {
    if (movimentoAberto(ferramentaId)) {
      throw new Error('Esta ferramenta já está em uso.');
    }
    return criar('movimentacoes', {
      ferramenta_id: ferramentaId,
      mecanico_id: mecanicoId,
      saida: new Date().toISOString(),
      observacao_saida: observacao || '',
    });
  }

  async function registrarDevolucao(movimentacaoId, observacao) {
    const mov = estado.movimentacoes.find(function (m) { return m.id === movimentacaoId; });
    if (!mov) throw new Error('Movimentação não encontrada.');
    const dados = {
      devolucao: new Date().toISOString(),
      observacao_devolucao: observacao || '',
    };
    if (conectado) {
      const linha = await atualizarRemoto('movimentacoes', movimentacaoId, dados);
      Object.assign(mov, linha || dados);
    } else {
      Object.assign(mov, dados);
      gravarLocal();
    }
    return mov;
  }

  window.App = {
    estado: estado,
    carregar: carregar,
    criar: function (tabela, dados) {
      return comMensagemAmigavel(function () { return criar(tabela, dados); });
    },
    atualizar: function (tabela, id, dados) {
      return comMensagemAmigavel(function () { return atualizar(tabela, id, dados); });
    },
    registrarSaida: function (ferramentaId, mecanicoId, observacao) {
      return comMensagemAmigavel(function () {
        return registrarSaida(ferramentaId, mecanicoId, observacao);
      });
    },
    registrarDevolucao: function (movimentacaoId, observacao) {
      return comMensagemAmigavel(function () {
        return registrarDevolucao(movimentacaoId, observacao);
      });
    },
    movimentoAberto: movimentoAberto,
    ultimoMovimento: ultimoMovimento,
    emUsoAgora: emUsoAgora,
    ferramenta: function (id) {
      return estado.ferramentas.find(function (f) { return f.id === id; });
    },
    mecanico: function (id) {
      return estado.mecanicos.find(function (m) { return m.id === id; });
    },
  };
})();

// Camada de dados: Supabase quando configurado, navegador como alternativa.
(function () {
  const cfg = window.CONFIG_SUPABASE || {};
  const url = String(cfg.url || '').trim().replace(/\/+$/, '');
  const chave = String(cfg.chave || '').trim();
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
    try {
      const corpo = await resp.json();
      return corpo.message || corpo.hint || ('Erro ' + resp.status);
    } catch (e) {
      return 'Erro ' + resp.status;
    }
  }

  async function listar(tabela, ordem) {
    const resp = await fetch(url + '/rest/v1/' + tabela + '?select=*&order=' + ordem, {
      headers: cabecalhos(),
    });
    if (!resp.ok) throw new Error(await erroDaResposta(resp));
    return resp.json();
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
      estado.erro = e.message || 'Não foi possível ler os dados.';
    } finally {
      estado.carregando = false;
    }
  }

  async function criar(tabela, dados) {
    if (conectado) {
      const linha = await inserirRemoto(tabela, dados);
      estado[tabela].push(linha);
      return linha;
    }
    const linha = Object.assign({ id: novoId(), criado_em: new Date().toISOString() }, dados);
    estado[tabela].push(linha);
    gravarLocal();
    return linha;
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
    criar: criar,
    registrarSaida: registrarSaida,
    registrarDevolucao: registrarDevolucao,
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

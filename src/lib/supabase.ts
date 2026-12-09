import type { Dados, Ferramenta, Mecanico, Movimentacao } from '@/types'
import { CHAVE_PUBLICA_SUPABASE, URL_SUPABASE } from './credenciais'

/**
 * Cliente mínimo do Supabase usando a API REST (PostgREST).
 * Não há SDK instalado no projeto, então as chamadas são feitas com fetch.
 *
 * Configure no ambiente (arquivo .env local ou variáveis do servidor de deploy):
 *   VITE_SUPABASE_URL=https://<projeto>.supabase.co
 *   VITE_SUPABASE_ANON_KEY=<chave pública anon>
 * Sem essas variáveis, são usados os valores de src/lib/credenciais.ts.
 */
/** Lê a variável do ambiente, ignorando espaços e aspas que costumam sobrar ao colar o valor. */
function lerVariavel(nome: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string {
  const valor = import.meta.env[nome]
  if (typeof valor !== 'string' || !valor.trim()) {
    // Sem variável de ambiente, usa a credencial pública definida no projeto.
    return nome === 'VITE_SUPABASE_URL' ? URL_SUPABASE : CHAVE_PUBLICA_SUPABASE
  }
  return valor.trim().replace(/^(['"])(.*)\1$/, '$2').trim()
}

const URL_BASE = lerVariavel('VITE_SUPABASE_URL').replace(/\/+$/, '')
const CHAVE_ANON = lerVariavel('VITE_SUPABASE_ANON_KEY')
const URL_VALIDA = /^https?:\/\/[^/\s]+/i.test(URL_BASE)

export const supabaseConfigurado = Boolean(URL_VALIDA && CHAVE_ANON)

/** O que ainda falta para o aplicativo conseguir falar com o banco. */
export function pendenciasDeConfiguracao(): string[] {
  const pendencias: string[] = []
  if (!URL_BASE) pendencias.push('VITE_SUPABASE_URL')
  else if (!URL_VALIDA) pendencias.push('VITE_SUPABASE_URL (endereço inválido)')
  if (!CHAVE_ANON) pendencias.push('VITE_SUPABASE_ANON_KEY')
  return pendencias
}

interface LinhaFerramenta {
  id: string
  nome: string
  codigo: string
  categoria: string
  local: string
}

interface LinhaMecanico {
  id: string
  nome: string
  matricula: string
  setor: string
}

interface LinhaMovimentacao {
  id: string
  ferramenta_id: string
  mecanico_id: string
  saida: string
  devolucao: string | null
  observacao_saida: string
  observacao_devolucao: string
}

function paraFerramenta(l: LinhaFerramenta): Ferramenta {
  return { id: l.id, nome: l.nome, codigo: l.codigo, categoria: l.categoria, local: l.local }
}

function paraMecanico(l: LinhaMecanico): Mecanico {
  return { id: l.id, nome: l.nome, matricula: l.matricula, setor: l.setor }
}

function paraMovimentacao(l: LinhaMovimentacao): Movimentacao {
  return {
    id: l.id,
    ferramentaId: l.ferramenta_id,
    mecanicoId: l.mecanico_id,
    saida: l.saida,
    devolucao: l.devolucao,
    observacaoSaida: l.observacao_saida ?? '',
    observacaoDevolucao: l.observacao_devolucao ?? '',
  }
}

async function requisitar<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  if (!supabaseConfigurado) throw new Error('Supabase não configurado.')
  let resposta: Response
  try {
    resposta = await fetch(`${URL_BASE}/rest/v1/${caminho}`, {
    ...init,
    headers: {
      apikey: CHAVE_ANON,
      Authorization: `Bearer ${CHAVE_ANON}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
    })
  } catch {
    throw new Error('Não foi possível falar com o banco de dados. Verifique a conexão com a internet.')
  }
  if (!resposta.ok) {
    let mensagem = `Falha na comunicação com o banco (${resposta.status}).`
    try {
      const corpo = (await resposta.json()) as { message?: string; hint?: string; code?: string }
      if (corpo?.code === '23505') {
        // Código ou matrícula repetidos: o banco tem índice único para os dois.
        if (corpo.message?.includes('ferramentas_codigo')) mensagem = 'Já existe uma ferramenta com este código.'
        else if (corpo.message?.includes('mecanicos_matricula')) mensagem = 'Já existe um mecânico com esta matrícula.'
        else mensagem = 'Este registro já existe.'
      } else if (resposta.status === 401 || resposta.status === 403) {
        mensagem = 'O banco recusou o acesso. Confira a chave pública e as permissões das tabelas.'
      } else if (corpo?.message) {
        mensagem = corpo.message
      }
    } catch {
      // Resposta sem corpo JSON: mantém a mensagem padrão.
    }
    throw new Error(mensagem)
  }
  if (resposta.status === 204) return undefined as T
  return (await resposta.json()) as T
}

function primeiro<T>(valor: T | T[]): T {
  return Array.isArray(valor) ? valor[0] : valor
}

export async function buscarDados(): Promise<Dados> {
  const [ferramentas, mecanicos, movimentacoes] = await Promise.all([
    requisitar<LinhaFerramenta[]>('ferramentas?select=*&order=nome.asc'),
    requisitar<LinhaMecanico[]>('mecanicos?select=*&order=nome.asc'),
    requisitar<LinhaMovimentacao[]>('movimentacoes?select=*&order=saida.desc'),
  ])
  return {
    ferramentas: ferramentas.map(paraFerramenta),
    mecanicos: mecanicos.map(paraMecanico),
    movimentacoes: movimentacoes.map(paraMovimentacao),
  }
}

export async function inserirFerramenta(nova: Omit<Ferramenta, 'id'>): Promise<Ferramenta> {
  const linha = await requisitar<LinhaFerramenta[]>('ferramentas', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(nova),
  })
  return paraFerramenta(primeiro(linha))
}

export async function inserirMecanico(novo: Omit<Mecanico, 'id'>): Promise<Mecanico> {
  const linha = await requisitar<LinhaMecanico[]>('mecanicos', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(novo),
  })
  return paraMecanico(primeiro(linha))
}

/** A data e a hora da saída são gravadas pelo banco no momento da confirmação. */
export async function registrarSaidaNoBanco(
  ferramentaId: string,
  mecanicoId: string,
  observacao: string,
): Promise<Movimentacao> {
  const linha = await requisitar<LinhaMovimentacao | LinhaMovimentacao[]>(
    'rpc/registrar_saida',
    {
      method: 'POST',
      body: JSON.stringify({
        p_ferramenta_id: ferramentaId,
        p_mecanico_id: mecanicoId,
        p_observacao: observacao,
      }),
    },
  )
  return paraMovimentacao(primeiro(linha))
}

/** A data e a hora da devolução são gravadas pelo banco no momento da confirmação. */
export async function registrarDevolucaoNoBanco(
  movimentacaoId: string,
  observacao: string,
): Promise<Movimentacao> {
  const linha = await requisitar<LinhaMovimentacao | LinhaMovimentacao[]>(
    'rpc/registrar_devolucao',
    {
      method: 'POST',
      body: JSON.stringify({
        p_movimentacao_id: movimentacaoId,
        p_observacao: observacao,
      }),
    },
  )
  return paraMovimentacao(primeiro(linha))
}

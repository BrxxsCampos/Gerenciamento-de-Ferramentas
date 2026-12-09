import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { dadosIniciais } from '@/data/mock'
import {
  buscarDados,
  inserirFerramenta,
  inserirMecanico,
  registrarDevolucaoNoBanco,
  registrarSaidaNoBanco,
  supabaseConfigurado,
} from '@/lib/supabase'
import type { Dados, Movimentacao, NovaFerramenta, NovoMecanico } from '@/types'

const CHAVE = 'oficina:dados:v1'

const VAZIO: Dados = { ferramentas: [], mecanicos: [], movimentacoes: [] }

export interface Resultado {
  ok: boolean
  erro?: string
}

interface ContextoDados {
  dados: Dados
  carregando: boolean
  erro: string | null
  conectado: boolean
  recarregar: () => Promise<void>
  cadastrarFerramenta: (nova: NovaFerramenta) => Promise<Resultado>
  cadastrarMecanico: (novo: NovoMecanico) => Promise<Resultado>
  registrarSaida: (ferramentaId: string, mecanicoId: string, observacao: string) => Promise<Resultado>
  registrarDevolucao: (movimentacaoId: string, observacao: string) => Promise<Resultado>
}

const Contexto = createContext<ContextoDados | null>(null)

function carregarLocal(): Dados {
  try {
    const salvo = localStorage.getItem(CHAVE)
    if (salvo) {
      const dados = JSON.parse(salvo) as Dados
      if (
        Array.isArray(dados.ferramentas) &&
        Array.isArray(dados.mecanicos) &&
        Array.isArray(dados.movimentacoes)
      ) {
        return dados
      }
    }
  } catch {
    // Dados corrompidos: usa o exemplo.
  }
  return dadosIniciais
}

function novoId(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function mensagemDeErro(erro: unknown): string {
  return erro instanceof Error ? erro.message : 'Não foi possível concluir a operação.'
}

export function ProvedorDados({ children }: { children: ReactNode }) {
  const [dados, setDados] = useState<Dados>(() => (supabaseConfigurado ? VAZIO : carregarLocal()))
  const [carregando, setCarregando] = useState(supabaseConfigurado)
  const [erro, setErro] = useState<string | null>(null)

  const recarregar = useCallback(async () => {
    if (!supabaseConfigurado) return
    setCarregando(true)
    try {
      setDados(await buscarDados())
      setErro(null)
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  // Sem banco configurado, os dados continuam salvos neste aparelho.
  useEffect(() => {
    if (supabaseConfigurado) return
    try {
      localStorage.setItem(CHAVE, JSON.stringify(dados))
    } catch {
      // Sem armazenamento disponível: os dados valem só nesta sessão.
    }
  }, [dados])

  const valor = useMemo<ContextoDados>(
    () => ({
      dados,
      carregando,
      erro,
      conectado: supabaseConfigurado,
      recarregar,

      cadastrarFerramenta: async (nova) => {
        try {
          if (supabaseConfigurado) {
            const ferramenta = await inserirFerramenta(nova)
            setDados((atual) => ({ ...atual, ferramentas: [...atual.ferramentas, ferramenta] }))
          } else {
            setDados((atual) => ({
              ...atual,
              ferramentas: [...atual.ferramentas, { id: novoId('f'), ...nova }],
            }))
          }
          return { ok: true }
        } catch (falha) {
          return { ok: false, erro: mensagemDeErro(falha) }
        }
      },

      cadastrarMecanico: async (novo) => {
        try {
          if (supabaseConfigurado) {
            const mecanico = await inserirMecanico(novo)
            setDados((atual) => ({ ...atual, mecanicos: [...atual.mecanicos, mecanico] }))
          } else {
            setDados((atual) => ({
              ...atual,
              mecanicos: [...atual.mecanicos, { id: novoId('m'), ...novo }],
            }))
          }
          return { ok: true }
        } catch (falha) {
          return { ok: false, erro: mensagemDeErro(falha) }
        }
      },

      registrarSaida: async (ferramentaId, mecanicoId, observacao) => {
        try {
          if (supabaseConfigurado) {
            const movimentacao = await registrarSaidaNoBanco(ferramentaId, mecanicoId, observacao)
            setDados((atual) => ({
              ...atual,
              movimentacoes: [movimentacao, ...atual.movimentacoes],
            }))
          } else {
            setDados((atual) => {
              const jaEmUso = atual.movimentacoes.some(
                (m) => m.ferramentaId === ferramentaId && m.devolucao === null,
              )
              if (jaEmUso) return atual
              const movimentacao: Movimentacao = {
                id: novoId('v'),
                ferramentaId,
                mecanicoId,
                saida: new Date().toISOString(),
                devolucao: null,
                observacaoSaida: observacao,
                observacaoDevolucao: '',
              }
              return { ...atual, movimentacoes: [movimentacao, ...atual.movimentacoes] }
            })
          }
          return { ok: true }
        } catch (falha) {
          return { ok: false, erro: mensagemDeErro(falha) }
        }
      },

      registrarDevolucao: async (movimentacaoId, observacao) => {
        try {
          if (supabaseConfigurado) {
            const devolvida = await registrarDevolucaoNoBanco(movimentacaoId, observacao)
            setDados((atual) => ({
              ...atual,
              movimentacoes: atual.movimentacoes.map((m) => (m.id === devolvida.id ? devolvida : m)),
            }))
          } else {
            const agora = new Date().toISOString()
            setDados((atual) => ({
              ...atual,
              movimentacoes: atual.movimentacoes.map((m) =>
                m.id === movimentacaoId && m.devolucao === null
                  ? { ...m, devolucao: agora, observacaoDevolucao: observacao }
                  : m,
              ),
            }))
          }
          return { ok: true }
        } catch (falha) {
          return { ok: false, erro: mensagemDeErro(falha) }
        }
      },
    }),
    [dados, carregando, erro, recarregar],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useDados(): ContextoDados {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('useDados precisa estar dentro de ProvedorDados')
  return contexto
}

/** Empréstimo em aberto de uma ferramenta, se houver. */
export function emprestimoAberto(movimentacoes: Movimentacao[], ferramentaId: string) {
  return movimentacoes.find((m) => m.ferramentaId === ferramentaId && m.devolucao === null) ?? null
}

/** Registro mais recente de uso de uma ferramenta (em aberto ou já devolvido). */
export function ultimoUso(movimentacoes: Movimentacao[], ferramentaId: string) {
  return (
    movimentacoes
      .filter((m) => m.ferramentaId === ferramentaId)
      .sort((a, b) => b.saida.localeCompare(a.saida))[0] ?? null
  )
}

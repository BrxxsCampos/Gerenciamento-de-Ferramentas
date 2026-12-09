export interface Ferramenta {
  id: string
  nome: string
  codigo: string
  categoria: string
  local: string
}

export interface Mecanico {
  id: string
  nome: string
  matricula: string
  setor: string
}

export interface Movimentacao {
  id: string
  ferramentaId: string
  mecanicoId: string
  saida: string
  devolucao: string | null
  observacaoSaida: string
  observacaoDevolucao: string
}

export interface Dados {
  ferramentas: Ferramenta[]
  mecanicos: Mecanico[]
  movimentacoes: Movimentacao[]
}

export interface NovaFerramenta {
  nome: string
  codigo: string
  categoria: string
  local: string
}

export interface NovoMecanico {
  nome: string
  matricula: string
  setor: string
}

export const CATEGORIAS = [
  'Manual',
  'Elétrica',
  'Pneumática',
  'Medição',
  'Elevação',
  'Diagnóstico',
]

export const SETORES = ['Motor', 'Freios', 'Suspensão', 'Elétrica', 'Funilaria', 'Revisão']

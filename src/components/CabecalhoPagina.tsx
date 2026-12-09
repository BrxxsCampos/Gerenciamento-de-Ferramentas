import type { ReactNode } from 'react'

interface Props {
  titulo: string
  descricao?: string
  acoes?: ReactNode
}

/** Cabeçalho padrão das telas: título, descrição e ações à direita. */
export function CabecalhoPagina({ titulo, descricao, acoes }: Props) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{titulo}</h1>
        {descricao && <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {acoes && <div className="flex shrink-0 flex-wrap items-center gap-2">{acoes}</div>}
    </div>
  )
}

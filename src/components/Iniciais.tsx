import { cn } from '@/lib/utils'

/** Círculo com as iniciais do nome, usado para identificar mecânicos. */
export function Iniciais({ nome, className }: { nome: string; className?: string }) {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  const texto =
    partes.length === 0
      ? '?'
      : partes.length === 1
        ? partes[0].slice(0, 2)
        : `${partes[0][0]}${partes[partes.length - 1][0]}`

  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold uppercase text-primary ring-1 ring-primary/15',
        className,
      )}
    >
      {texto}
    </span>
  )
}

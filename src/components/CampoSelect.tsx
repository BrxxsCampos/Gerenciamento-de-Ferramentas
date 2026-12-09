import { cn } from '@/lib/utils'

interface Props {
  id: string
  rotulo: string
  valor: string
  aoMudar: (valor: string) => void
  opcoes: { valor: string; rotulo: string }[]
  className?: string
}

export function CampoSelect({ id, rotulo, valor, aoMudar, opcoes, className }: Props) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium leading-none">
        {rotulo}
      </label>
      <select
        id={id}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
    </div>
  )
}

interface SelectSimplesProps {
  valor: string
  aoMudar: (valor: string) => void
  opcoes: { valor: string; rotulo: string }[]
  rotuloAcessivel: string
  className?: string
}

export function SelectSimples({ valor, aoMudar, opcoes, rotuloAcessivel, className }: SelectSimplesProps) {
  return (
    <select
      aria-label={rotuloAcessivel}
      value={valor}
      onChange={(e) => aoMudar(e.target.value)}
      className={cn(
        'h-10 rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        className,
      )}
    >
      {opcoes.map((opcao) => (
        <option key={opcao.valor} value={opcao.valor}>
          {opcao.rotulo}
        </option>
      ))}
    </select>
  )
}

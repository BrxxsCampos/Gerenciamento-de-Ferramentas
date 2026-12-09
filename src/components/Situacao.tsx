import { cn } from '@/lib/utils'

export function Etiqueta({
  children,
  tom,
  className,
}: {
  children: React.ReactNode
  tom: 'disponivel' | 'em_uso' | 'neutro'
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        tom === 'disponivel' && 'bg-secondary text-foreground ring-foreground/20',
        tom === 'em_uso' && 'bg-primary/10 text-primary ring-primary/30',
        tom === 'neutro' && 'bg-secondary text-secondary-foreground ring-border',
        className,
      )}
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          tom === 'disponivel' && 'bg-foreground',
          tom === 'em_uso' && 'bg-primary',
          tom === 'neutro' && 'bg-muted-foreground',
        )}
        aria-hidden="true"
      />
      {children}
    </span>
  )
}

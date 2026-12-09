import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CornerDownLeft,
  History,
  Wrench,
} from 'lucide-react'
import { useDados } from '@/context/dados'
import { cn } from '@/lib/utils'
import { duracao, formatarDataHora, saidaDeHoje, tempoRelativo } from '@/lib/datas'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { DevolucaoDialog } from '@/components/DevolucaoDialog'
import { Iniciais } from '@/components/Iniciais'
import { Etiqueta } from '@/components/Situacao'
import type { Movimentacao } from '@/types'

export default function Painel() {
  const { dados } = useDados()
  const [paraDevolver, setParaDevolver] = useState<Movimentacao | null>(null)

  const emUso = useMemo(
    () =>
      dados.movimentacoes
        .filter((m) => m.devolucao === null)
        .sort((a, b) => a.saida.localeCompare(b.saida)),
    [dados.movimentacoes],
  )

  const recentes = useMemo(
    () => [...dados.movimentacoes].sort((a, b) => b.saida.localeCompare(a.saida)).slice(0, 6),
    [dados.movimentacoes],
  )

  const nomeFerramenta = (id: string) =>
    dados.ferramentas.find((f) => f.id === id)?.nome ?? 'Ferramenta removida'
  const nomeMecanico = (id: string) =>
    dados.mecanicos.find((m) => m.id === id)?.nome ?? 'Mecânico removido'

  const resumo = [
    { rotulo: 'Ferramentas', valor: dados.ferramentas.length, icone: Wrench, tom: 'neutro' },
    {
      rotulo: 'Disponíveis',
      valor: dados.ferramentas.length - emUso.length,
      icone: CheckCircle2,
      tom: 'disponivel',
    },
    { rotulo: 'Em uso', valor: emUso.length, icone: ArrowRightLeft, tom: 'em_uso' },
    {
      rotulo: 'Saídas hoje',
      valor: dados.movimentacoes.filter((m) => saidaDeHoje(m.saida)).length,
      icone: CalendarClock,
      tom: 'neutro',
    },
  ] as const

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Painel da oficina"
        descricao="O que está fora do armário agora e as últimas movimentações."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {resumo.map((item) => (
          <div
            key={item.rotulo}
            className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs"
          >
            <span
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-xl',
                item.tom === 'disponivel' && 'bg-secondary text-foreground',
                item.tom === 'em_uso' && 'bg-primary/12 text-primary',
                item.tom === 'neutro' && 'bg-secondary text-foreground',
              )}
            >
              <item.icone className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-muted-foreground">{item.rotulo}</p>
              <p className="text-2xl leading-tight font-semibold tabular-nums">{item.valor}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <CardTitle>Ferramentas em uso</CardTitle>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground tabular-nums">
              {emUso.length}
            </span>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {emUso.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center">
                <CheckCircle2 className="size-8 text-foreground" aria-hidden="true" />
                <p className="text-sm font-medium">Tudo no armário</p>
                <p className="text-sm text-muted-foreground">
                  Nenhuma ferramenta fora do armário no momento.
                </p>
              </div>
            ) : (
              emUso.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-3 rounded-xl border bg-background/60 p-3.5 transition-colors hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 gap-3">
                    <span
                      className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary"
                      aria-hidden="true"
                    >
                      <Wrench className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/ferramentas/${m.ferramentaId}`}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {nomeFerramenta(m.ferramentaId)}
                        </Link>
                        <Etiqueta tom="em_uso">Em uso há {duracao(m.saida)}</Etiqueta>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Com <span className="font-medium text-foreground">{nomeMecanico(m.mecanicoId)}</span>
                        {' · '}saiu {tempoRelativo(m.saida)} ({formatarDataHora(m.saida)})
                      </p>
                      {m.observacaoSaida && (
                        <p className="mt-1 text-sm text-muted-foreground">{m.observacaoSaida}</p>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-start sm:self-center"
                    onClick={() => setParaDevolver(m)}
                  >
                    <CornerDownLeft aria-hidden="true" />
                    Devolver
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between gap-2">
            <CardTitle>Últimas movimentações</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/historico">
                Ver tudo
                <ChevronRight aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentes.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center">
                <History className="size-8 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">Ainda não há saídas registradas.</p>
              </div>
            ) : (
              <ol className="relative flex flex-col gap-4 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-border">
                {recentes.map((m) => (
                  <li key={m.id} className="relative pl-6">
                    <span
                      className={cn(
                        'absolute top-1.5 left-0 size-3.5 rounded-full border-2 border-card',
                        m.devolucao ? 'bg-muted-foreground/45' : 'bg-primary',
                      )}
                      aria-hidden="true"
                    />
                    <div className="flex items-start gap-2.5">
                      <Iniciais nome={nomeMecanico(m.mecanicoId)} className="size-8 text-[11px]" />
                      <div className="min-w-0">
                        <Link
                          to={`/ferramentas/${m.ferramentaId}`}
                          className="block truncate font-medium hover:text-primary hover:underline"
                        >
                          {nomeFerramenta(m.ferramentaId)}
                        </Link>
                        <p className="text-sm text-muted-foreground">{nomeMecanico(m.mecanicoId)}</p>
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                          Saída {formatarDataHora(m.saida)}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {m.devolucao
                            ? `Devolução ${formatarDataHora(m.devolucao)}`
                            : 'Ainda não devolvida'}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <DevolucaoDialog movimentacao={paraDevolver} aoFechar={() => setParaDevolver(null)} />
    </div>
  )
}

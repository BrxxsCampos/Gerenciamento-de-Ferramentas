import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRightLeft, CornerDownLeft, History, MapPin, UserCheck } from 'lucide-react'
import { emprestimoAberto, ultimoUso, useDados } from '@/context/dados'
import { cn } from '@/lib/utils'
import { duracao, formatarDataHora } from '@/lib/datas'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DevolucaoDialog } from '@/components/DevolucaoDialog'
import { Iniciais } from '@/components/Iniciais'
import { SaidaDialog } from '@/components/SaidaDialog'
import { Etiqueta } from '@/components/Situacao'
import type { Movimentacao } from '@/types'

export default function FerramentaDetalhe() {
  const { id = '' } = useParams()
  const { dados } = useDados()
  const [saidaAberta, setSaidaAberta] = useState(false)
  const [paraDevolver, setParaDevolver] = useState<Movimentacao | null>(null)

  const ferramenta = dados.ferramentas.find((f) => f.id === id)
  const aberto = ferramenta ? emprestimoAberto(dados.movimentacoes, ferramenta.id) : null
  const uso = ferramenta ? ultimoUso(dados.movimentacoes, ferramenta.id) : null

  const historico = useMemo(
    () =>
      dados.movimentacoes
        .filter((m) => m.ferramentaId === id)
        .sort((a, b) => b.saida.localeCompare(a.saida)),
    [dados.movimentacoes, id],
  )

  const nomeMecanico = (mecanicoId: string) =>
    dados.mecanicos.find((m) => m.id === mecanicoId)?.nome ?? 'Mecânico removido'

  if (!ferramenta) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm text-muted-foreground">Ferramenta não encontrada.</p>
        <Button variant="outline" asChild>
          <Link to="/ferramentas">
            <ArrowLeft aria-hidden="true" />
            Voltar para ferramentas
          </Link>
        </Button>
      </div>
    )
  }

  const mecanicoUltimo = uso ? nomeMecanico(uso.mecanicoId) : null

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-3 mb-2">
          <Link to="/ferramentas">
            <ArrowLeft aria-hidden="true" />
            Ferramentas
          </Link>
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{ferramenta.nome}</h1>
              <Etiqueta tom={aberto ? 'em_uso' : 'disponivel'}>
                {aberto ? 'Em uso' : 'Disponível'}
              </Etiqueta>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-xs text-secondary-foreground">
                {ferramenta.codigo}
              </span>
              <span>{ferramenta.categoria}</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden="true" />
                {ferramenta.local}
              </span>
            </div>
          </div>
          {aberto ? (
            <Button variant="outline" onClick={() => setParaDevolver(aberto)}>
              <CornerDownLeft aria-hidden="true" />
              Registrar devolução
            </Button>
          ) : (
            <Button onClick={() => setSaidaAberta(true)}>
              <ArrowRightLeft aria-hidden="true" />
              Registrar saída
            </Button>
          )}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="size-4 text-primary" aria-hidden="true" />
              Último usuário
            </CardTitle>
          </CardHeader>
          <CardContent>
            {uso ? (
              <div className="flex items-start gap-3">
                <Iniciais nome={mecanicoUltimo ?? ''} className="size-11 text-sm" />
                <div className="min-w-0">
                  <p className="font-medium">{mecanicoUltimo}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Retirou em {formatarDataHora(uso.saida)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {uso.devolucao
                      ? `Devolveu em ${formatarDataHora(uso.devolucao)} (${duracao(uso.saida, uso.devolucao)} de uso)`
                      : 'Ainda está com a ferramenta'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Esta ferramenta ainda não foi utilizada.</p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <History className="size-4 text-primary" aria-hidden="true" />
              Histórico de uso
            </CardTitle>
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground tabular-nums">
              {historico.length}
            </span>
          </CardHeader>
          <CardContent>
            {historico.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma saída registrada.</p>
            ) : (
              <ol className="relative flex flex-col gap-5 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-border">
                {historico.map((m) => (
                  <li key={m.id} className="relative pl-6">
                    <span
                      className={cn(
                        'absolute top-1.5 left-0 size-3.5 rounded-full border-2 border-card',
                        m.devolucao ? 'bg-muted-foreground/45' : 'bg-primary',
                      )}
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{nomeMecanico(m.mecanicoId)}</span>
                      <Etiqueta tom={m.devolucao ? 'neutro' : 'em_uso'}>
                        {m.devolucao ? 'Devolvida' : 'Em uso'}
                      </Etiqueta>
                    </div>
                    <dl className="mt-1.5 grid gap-1 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-muted-foreground">Saída</dt>
                        <dd className="tabular-nums">{formatarDataHora(m.saida)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Devolução</dt>
                        <dd className="tabular-nums">
                          {m.devolucao ? formatarDataHora(m.devolucao) : '—'}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Tempo de uso: {duracao(m.saida, m.devolucao)}
                    </p>
                    {m.observacaoSaida && (
                      <p className="mt-1 text-sm text-muted-foreground">Saída: {m.observacaoSaida}</p>
                    )}
                    {m.observacaoDevolucao && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Devolução: {m.observacaoDevolucao}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <SaidaDialog
        aberto={saidaAberta}
        aoFechar={() => setSaidaAberta(false)}
        ferramentaInicial={ferramenta.id}
      />
      <DevolucaoDialog movimentacao={paraDevolver} aoFechar={() => setParaDevolver(null)} />
    </div>
  )
}

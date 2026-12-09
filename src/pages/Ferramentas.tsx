import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightLeft, CornerDownLeft, History, MapPin, Plus, Search, Wrench } from 'lucide-react'
import { emprestimoAberto, ultimoUso, useDados } from '@/context/dados'
import { cn } from '@/lib/utils'
import { formatarDataHora } from '@/lib/datas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { DevolucaoDialog } from '@/components/DevolucaoDialog'
import { NovaFerramentaDialog } from '@/components/NovaFerramentaDialog'
import { SaidaDialog } from '@/components/SaidaDialog'
import { Etiqueta } from '@/components/Situacao'
import type { Movimentacao } from '@/types'

const FILTROS = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'disponiveis', rotulo: 'Disponíveis' },
  { valor: 'em_uso', rotulo: 'Em uso' },
] as const

export default function Ferramentas() {
  const { dados } = useDados()
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState<string>('todas')
  const [novaAberta, setNovaAberta] = useState(false)
  const [saidaFerramenta, setSaidaFerramenta] = useState<string | null>(null)
  const [paraDevolver, setParaDevolver] = useState<Movimentacao | null>(null)

  const linhas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return dados.ferramentas
      .map((ferramenta) => {
        const aberto = emprestimoAberto(dados.movimentacoes, ferramenta.id)
        const uso = ultimoUso(dados.movimentacoes, ferramenta.id)
        const mecanicoAberto = aberto
          ? dados.mecanicos.find((m) => m.id === aberto.mecanicoId)
          : null
        const mecanicoUso = uso ? dados.mecanicos.find((m) => m.id === uso.mecanicoId) : null
        return { ferramenta, aberto, uso, mecanicoAberto, mecanicoUso }
      })
      .filter((linha) => {
        if (situacao === 'disponiveis' && linha.aberto) return false
        if (situacao === 'em_uso' && !linha.aberto) return false
        if (!termo) return true
        const alvo = `${linha.ferramenta.nome} ${linha.ferramenta.codigo} ${linha.ferramenta.categoria} ${linha.ferramenta.local} ${linha.mecanicoUso?.nome ?? ''}`.toLowerCase()
        return alvo.includes(termo)
      })
      .sort((a, b) => a.ferramenta.nome.localeCompare(b.ferramenta.nome, 'pt-BR'))
  }, [dados, busca, situacao])

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Ferramentas"
        descricao="Consulte a situação de cada ferramenta e quem a utilizou por último."
        acoes={
          <Button onClick={() => setNovaAberta(true)}>
            <Plus aria-hidden="true" />
            Nova ferramenta
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, código, local ou mecânico"
            aria-label="Buscar ferramentas"
            className="pl-10"
          />
        </div>
        <div
          role="group"
          aria-label="Filtrar por situação"
          className="grid grid-cols-3 gap-1 rounded-xl border bg-card p-1 sm:flex"
        >
          {FILTROS.map((filtro) => (
            <button
              key={filtro.valor}
              type="button"
              aria-pressed={situacao === filtro.valor}
              onClick={() => setSituacao(filtro.valor)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                situacao === filtro.valor
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {filtro.rotulo}
            </button>
          ))}
        </div>
      </div>

      {linhas.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-4 py-12 text-center">
          <Wrench className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">Nenhuma ferramenta encontrada</p>
          <p className="text-sm text-muted-foreground">Tente outro termo ou mude o filtro de situação.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {linhas.map(({ ferramenta, aberto, uso, mecanicoAberto, mecanicoUso }) => (
            <li
              key={ferramenta.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/30"
            >
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/ferramentas/${ferramenta.id}`}
                    className="leading-snug font-medium hover:text-primary hover:underline"
                  >
                    {ferramenta.nome}
                  </Link>
                  <Etiqueta tom={aberto ? 'em_uso' : 'disponivel'} className="shrink-0">
                    {aberto ? 'Em uso' : 'Disponível'}
                  </Etiqueta>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-secondary-foreground">
                    {ferramenta.codigo}
                  </span>
                  <span>{ferramenta.categoria}</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" aria-hidden="true" />
                    {ferramenta.local}
                  </span>
                </div>

                <div className="mt-3 rounded-xl bg-muted/60 px-3 py-2 text-sm">
                  {aberto ? (
                    <>
                      <p className="text-xs text-muted-foreground">Com agora</p>
                      <p className="font-medium">{mecanicoAberto?.nome}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        desde {formatarDataHora(aberto.saida)}
                      </p>
                    </>
                  ) : uso ? (
                    <>
                      <p className="text-xs text-muted-foreground">Último usuário</p>
                      <p className="font-medium">{mecanicoUso?.nome}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        em {formatarDataHora(uso.saida)}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">Ainda não utilizada</p>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                {aberto ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setParaDevolver(aberto)}
                  >
                    <CornerDownLeft aria-hidden="true" />
                    Devolver
                  </Button>
                ) : (
                  <Button size="sm" className="flex-1" onClick={() => setSaidaFerramenta(ferramenta.id)}>
                    <ArrowRightLeft aria-hidden="true" />
                    Emprestar
                  </Button>
                )}
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/ferramentas/${ferramenta.id}`}>
                    <History aria-hidden="true" />
                    Histórico
                  </Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <NovaFerramentaDialog aberto={novaAberta} aoFechar={() => setNovaAberta(false)} />
      <SaidaDialog
        aberto={saidaFerramenta !== null}
        aoFechar={() => setSaidaFerramenta(null)}
        ferramentaInicial={saidaFerramenta ?? undefined}
      />
      <DevolucaoDialog movimentacao={paraDevolver} aoFechar={() => setParaDevolver(null)} />
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { History, Search } from 'lucide-react'
import { useDados } from '@/context/dados'
import { duracao, formatarDataHora } from '@/lib/datas'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { Input } from '@/components/ui/input'
import { SelectSimples } from '@/components/CampoSelect'
import { Iniciais } from '@/components/Iniciais'
import { Etiqueta } from '@/components/Situacao'

export default function Historico() {
  const { dados } = useDados()
  const [busca, setBusca] = useState('')
  const [ferramentaId, setFerramentaId] = useState('todas')
  const [mecanicoId, setMecanicoId] = useState('todos')
  const [situacao, setSituacao] = useState('todas')

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return dados.movimentacoes
      .filter((m) => {
        if (ferramentaId !== 'todas' && m.ferramentaId !== ferramentaId) return false
        if (mecanicoId !== 'todos' && m.mecanicoId !== mecanicoId) return false
        if (situacao === 'em_uso' && m.devolucao !== null) return false
        if (situacao === 'devolvidas' && m.devolucao === null) return false
        if (!termo) return true
        const ferramenta = dados.ferramentas.find((f) => f.id === m.ferramentaId)
        const mecanico = dados.mecanicos.find((x) => x.id === m.mecanicoId)
        const alvo = `${ferramenta?.nome ?? ''} ${ferramenta?.codigo ?? ''} ${mecanico?.nome ?? ''} ${m.observacaoSaida} ${m.observacaoDevolucao}`.toLowerCase()
        return alvo.includes(termo)
      })
      .sort((a, b) => b.saida.localeCompare(a.saida))
  }, [dados, busca, ferramentaId, mecanicoId, situacao])

  const nomeFerramenta = (id: string) =>
    dados.ferramentas.find((f) => f.id === id)?.nome ?? 'Ferramenta removida'
  const nomeMecanico = (id: string) =>
    dados.mecanicos.find((m) => m.id === id)?.nome ?? 'Mecânico removido'

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Histórico"
        descricao="Todas as saídas e devoluções, com data e hora. Filtre por ferramenta para ver quem a usou por último."
      />

      <div className="grid gap-3 rounded-2xl border bg-card p-3 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar ferramenta, mecânico ou observação"
            aria-label="Buscar no histórico"
            className="pl-10"
          />
        </div>
        <SelectSimples
          valor={ferramentaId}
          aoMudar={setFerramentaId}
          rotuloAcessivel="Filtrar por ferramenta"
          opcoes={[
            { valor: 'todas', rotulo: 'Todas as ferramentas' },
            ...dados.ferramentas.map((f) => ({ valor: f.id, rotulo: `${f.nome} (${f.codigo})` })),
          ]}
        />
        <SelectSimples
          valor={mecanicoId}
          aoMudar={setMecanicoId}
          rotuloAcessivel="Filtrar por mecânico"
          opcoes={[
            { valor: 'todos', rotulo: 'Todos os mecânicos' },
            ...dados.mecanicos.map((m) => ({ valor: m.id, rotulo: m.nome })),
          ]}
        />
        <SelectSimples
          valor={situacao}
          aoMudar={setSituacao}
          rotuloAcessivel="Filtrar por situação"
          opcoes={[
            { valor: 'todas', rotulo: 'Todas as situações' },
            { valor: 'em_uso', rotulo: 'Em uso' },
            { valor: 'devolvidas', rotulo: 'Devolvidas' },
          ]}
        />
      </div>

      {lista.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-4 py-12 text-center">
          <History className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">Nenhum registro encontrado</p>
          <p className="text-sm text-muted-foreground">Ajuste os filtros para ver outras movimentações.</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((m) => (
            <li key={m.id} className="rounded-2xl border bg-card p-4 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <Iniciais nome={nomeMecanico(m.mecanicoId)} />
                  <div className="min-w-0">
                    <Link
                      to={`/ferramentas/${m.ferramentaId}`}
                      className="block truncate font-medium hover:text-primary hover:underline"
                    >
                      {nomeFerramenta(m.ferramentaId)}
                    </Link>
                    <p className="text-sm text-muted-foreground">com {nomeMecanico(m.mecanicoId)}</p>
                  </div>
                </div>
                <Etiqueta tom={m.devolucao ? 'neutro' : 'em_uso'}>
                  {m.devolucao ? 'Devolvida' : 'Em uso'}
                </Etiqueta>
              </div>

              <dl className="mt-3 grid gap-3 rounded-xl bg-muted/60 px-3 py-2.5 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Saída</dt>
                  <dd className="tabular-nums">{formatarDataHora(m.saida)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Devolução</dt>
                  <dd className="tabular-nums">{m.devolucao ? formatarDataHora(m.devolucao) : '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tempo de uso</dt>
                  <dd>{duracao(m.saida, m.devolucao)}</dd>
                </div>
              </dl>

              {m.observacaoSaida && (
                <p className="mt-2 text-sm text-muted-foreground">Saída: {m.observacaoSaida}</p>
              )}
              {m.observacaoDevolucao && (
                <p className="mt-1 text-sm text-muted-foreground">Devolução: {m.observacaoDevolucao}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

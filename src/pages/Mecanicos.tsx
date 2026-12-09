import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Users, Wrench } from 'lucide-react'
import { useDados } from '@/context/dados'
import { duracao } from '@/lib/datas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CabecalhoPagina } from '@/components/CabecalhoPagina'
import { Iniciais } from '@/components/Iniciais'
import { NovoMecanicoDialog } from '@/components/NovoMecanicoDialog'
import { Etiqueta } from '@/components/Situacao'

export default function Mecanicos() {
  const { dados } = useDados()
  const [busca, setBusca] = useState('')
  const [novoAberto, setNovoAberto] = useState(false)

  const linhas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return dados.mecanicos
      .map((mecanico) => {
        const emUso = dados.movimentacoes
          .filter((m) => m.mecanicoId === mecanico.id && m.devolucao === null)
          .sort((a, b) => a.saida.localeCompare(b.saida))
        const total = dados.movimentacoes.filter((m) => m.mecanicoId === mecanico.id).length
        return { mecanico, emUso, total }
      })
      .filter(({ mecanico }) => {
        if (!termo) return true
        return `${mecanico.nome} ${mecanico.matricula} ${mecanico.setor}`.toLowerCase().includes(termo)
      })
      .sort((a, b) => a.mecanico.nome.localeCompare(b.mecanico.nome, 'pt-BR'))
  }, [dados, busca])

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina
        titulo="Mecânicos"
        descricao="Quem pode retirar ferramentas e o que cada um está com agora."
        acoes={
          <Button onClick={() => setNovoAberto(true)}>
            <Plus aria-hidden="true" />
            Novo mecânico
          </Button>
        }
      />

      <div className="relative sm:max-w-md">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, matrícula ou setor"
          aria-label="Buscar mecânicos"
          className="pl-10"
        />
      </div>

      {linhas.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card px-4 py-12 text-center">
          <Users className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">
            {dados.mecanicos.length === 0 ? 'Nenhum mecânico cadastrado' : 'Nenhum mecânico encontrado'}
          </p>
          <p className="text-sm text-muted-foreground">
            {dados.mecanicos.length === 0
              ? 'Use o botão "Novo mecânico" para cadastrar o primeiro.'
              : 'Tente outro termo de busca.'}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {linhas.map(({ mecanico, emUso, total }) => (
            <li
              key={mecanico.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border bg-card p-4 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Iniciais nome={mecanico.nome} />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{mecanico.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {mecanico.setor} · mat. {mecanico.matricula}
                      </p>
                    </div>
                  </div>
                  <Etiqueta tom={emUso.length > 0 ? 'em_uso' : 'disponivel'} className="shrink-0">
                    {emUso.length > 0 ? `${emUso.length} em uso` : 'Livre'}
                  </Etiqueta>
                </div>

                <div className="mt-3 rounded-xl bg-muted/60 px-3 py-2">
                  {emUso.length > 0 ? (
                    <ul className="flex flex-col gap-1.5 text-sm">
                      {emUso.map((m) => {
                        const ferramenta = dados.ferramentas.find((f) => f.id === m.ferramentaId)
                        return (
                          <li key={m.id} className="flex items-center justify-between gap-2">
                            <Link
                              to={`/ferramentas/${m.ferramentaId}`}
                              className="inline-flex min-w-0 items-center gap-1.5 font-medium hover:text-primary hover:underline"
                            >
                              <Wrench className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                              <span className="truncate">{ferramenta?.nome}</span>
                            </Link>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              há {duracao(m.saida)}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Nenhuma ferramenta retirada no momento.
                    </p>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground">{total} retirada(s) no histórico</p>
            </li>
          ))}
        </ul>
      )}

      <NovoMecanicoDialog aberto={novoAberto} aoFechar={() => setNovoAberto(false)} />
    </div>
  )
}

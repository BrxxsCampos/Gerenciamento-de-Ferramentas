import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowRightLeft, History, LayoutDashboard, Users, Wrench } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useDados } from '@/context/dados'
import { Button } from '@/components/ui/button'
import { ConexaoDialog } from '@/components/ConexaoDialog'
import { SaidaDialog } from '@/components/SaidaDialog'

const NAVEGACAO = [
  { para: '/', rotulo: 'Painel', icone: LayoutDashboard, fim: true },
  { para: '/ferramentas', rotulo: 'Ferramentas', icone: Wrench, fim: false },
  { para: '/mecanicos', rotulo: 'Mecânicos', icone: Users, fim: false },
  { para: '/historico', rotulo: 'Histórico', icone: History, fim: false },
]

const TITULOS: { padrao: RegExp; titulo: string }[] = [
  { padrao: /^\/ferramentas\/.+/, titulo: 'Ferramenta' },
  { padrao: /^\/ferramentas/, titulo: 'Ferramentas' },
  { padrao: /^\/mecanicos/, titulo: 'Mecânicos' },
  { padrao: /^\/historico/, titulo: 'Histórico' },
  { padrao: /^\//, titulo: 'Painel' },
]

export function Layout() {
  const [saidaAberta, setSaidaAberta] = useState(false)
  const [conexaoAberta, setConexaoAberta] = useState(false)
  const local = useLocation()
  const { dados, carregando, erro, conectado, recarregar } = useDados()
  const titulo = TITULOS.find((item) => item.padrao.test(local.pathname))?.titulo ?? 'Painel'
  const emUso = dados.movimentacoes.filter((m) => m.devolucao === null).length
  const disponiveis = dados.ferramentas.length - emUso
  const hoje = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  })

  return (
    <div className="flex min-h-svh">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex h-16 items-center gap-3 px-5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <Wrench className="size-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <p className="font-semibold tracking-tight">Oficina</p>
            <p className="text-xs text-sidebar-foreground/60">Controle de ferramentas</p>
          </div>
        </div>

        <div className="px-4 pb-4">
          <Button className="w-full" onClick={() => setSaidaAberta(true)}>
            <ArrowRightLeft aria-hidden="true" />
            Registrar saída
          </Button>
        </div>

        <nav aria-label="Principal" className="flex flex-1 flex-col gap-1 px-3">
          <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-sidebar-foreground/45 uppercase">
            Menu
          </p>
          {NAVEGACAO.map((item) => (
            <NavLink
              key={item.para}
              to={item.para}
              end={item.fim}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                )
              }
            >
              <item.icone className="size-4" aria-hidden="true" />
              {item.rotulo}
              {item.para === '/ferramentas' && emUso > 0 && (
                <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground tabular-nums">
                  {emUso}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="m-3 rounded-xl border border-sidebar-border bg-sidebar-accent/50 p-3.5">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
            {emUso} em uso agora
          </p>
          <p className="mt-1 text-xs leading-relaxed text-sidebar-foreground/60">
            {disponiveis} disponíveis no armário.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-sidebar-foreground/60">
            {conectado
              ? 'Movimentações gravadas no banco de dados.'
              : 'Sem banco configurado: os dados ficam salvos só neste aparelho.'}
          </p>
          {!conectado && (
            <button
              type="button"
              onClick={() => setConexaoAberta(true)}
              className="mt-2 text-left text-xs font-medium text-sidebar-foreground/80 underline underline-offset-2 transition-colors hover:text-sidebar-foreground"
            >
              Como conectar ao banco
            </button>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/85 px-4 backdrop-blur-md md:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground md:hidden">
              <Wrench className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold md:text-base">{titulo}</p>
              <p className="hidden text-xs text-muted-foreground capitalize md:block">{hoje}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground sm:inline-flex">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              {emUso} em uso
            </span>
            <Button size="sm" className="md:hidden" onClick={() => setSaidaAberta(true)}>
              <ArrowRightLeft aria-hidden="true" />
              Registrar saída
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-12">
          {erro && (
            <div
              role="alert"
              className="mb-6 flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-destructive">
                Não foi possível carregar os dados do banco: {erro}
              </p>
              <Button variant="outline" size="sm" onClick={() => void recarregar()}>
                Tentar de novo
              </Button>
            </div>
          )}
          {carregando && dados.ferramentas.length === 0 ? (
            <p className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
              Carregando dados da oficina…
            </p>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-card/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAVEGACAO.map((item) => (
          <NavLink
            key={item.para}
            to={item.para}
            end={item.fim}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 py-2 text-[11px] font-medium transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground',
              )
            }
          >
            <span
              className={cn(
                'flex h-7 w-12 items-center justify-center rounded-full transition-colors',
                'in-[.active]:bg-primary/12',
              )}
            >
              <item.icone className="size-5" aria-hidden="true" />
            </span>
            {item.rotulo}
          </NavLink>
        ))}
      </nav>

      <SaidaDialog aberto={saidaAberta} aoFechar={() => setSaidaAberta(false)} />
      <ConexaoDialog aberto={conexaoAberta} aoFechar={() => setConexaoAberta(false)} />
    </div>
  )
}

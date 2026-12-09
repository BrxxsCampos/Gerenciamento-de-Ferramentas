import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ArrowRightLeft } from 'lucide-react'
import { emprestimoAberto, useDados } from '@/context/dados'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CampoSelect } from '@/components/CampoSelect'

interface Props {
  aberto: boolean
  aoFechar: () => void
  ferramentaInicial?: string
}

export function SaidaDialog({ aberto, aoFechar, ferramentaInicial }: Props) {
  const { dados, registrarSaida } = useDados()
  const [ferramentaId, setFerramentaId] = useState('')
  const [mecanicoId, setMecanicoId] = useState('')
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  const disponiveis = useMemo(
    () => dados.ferramentas.filter((f) => !emprestimoAberto(dados.movimentacoes, f.id)),
    [dados],
  )

  useEffect(() => {
    if (!aberto) return
    setFerramentaId(ferramentaInicial ?? '')
    setMecanicoId('')
    setObservacao('')
    setErro('')
    setSalvando(false)
  }, [aberto, ferramentaInicial])

  async function confirmar() {
    if (!ferramentaId) {
      setErro('Escolha a ferramenta.')
      return
    }
    if (!mecanicoId) {
      setErro('Escolha o mecânico.')
      return
    }
    const ferramenta = dados.ferramentas.find((f) => f.id === ferramentaId)
    const mecanico = dados.mecanicos.find((m) => m.id === mecanicoId)
    setSalvando(true)
    const resultado = await registrarSaida(ferramentaId, mecanicoId, observacao.trim())
    setSalvando(false)
    if (!resultado.ok) {
      setErro(resultado.erro ?? 'Não foi possível registrar a saída.')
      return
    }
    toast.success(`Saída registrada: ${ferramenta?.nome} com ${mecanico?.nome}.`)
    aoFechar()
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar saída</DialogTitle>
          <DialogDescription>
            A data e a hora da saída são gravadas no momento da confirmação.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {disponiveis.length === 0 ? (
            <p className="rounded-xl bg-muted/60 p-3.5 text-sm text-muted-foreground">
              Todas as ferramentas cadastradas estão em uso. Registre uma devolução para liberar uma.
            </p>
          ) : (
            <CampoSelect
              id="saida-ferramenta"
              rotulo="Ferramenta"
              valor={ferramentaId}
              aoMudar={(v) => {
                setFerramentaId(v)
                setErro('')
              }}
              opcoes={[
                { valor: '', rotulo: 'Selecione uma ferramenta' },
                ...disponiveis.map((f) => ({ valor: f.id, rotulo: `${f.nome} (${f.codigo})` })),
              ]}
            />
          )}

          <CampoSelect
            id="saida-mecanico"
            rotulo="Mecânico"
            valor={mecanicoId}
            aoMudar={(v) => {
              setMecanicoId(v)
              setErro('')
            }}
            opcoes={[
              { valor: '', rotulo: 'Selecione um mecânico' },
              ...dados.mecanicos.map((m) => ({ valor: m.id, rotulo: `${m.nome} · ${m.setor}` })),
            ]}
          />

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="saida-observacao">Observação (opcional)</Label>
            <Input
              id="saida-observacao"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              placeholder="Ex.: troca da correia do Gol placa QWE-2A11"
            />
          </div>

          {erro && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            onClick={confirmar}
            disabled={salvando || disponiveis.length === 0 || dados.mecanicos.length === 0}
          >
            <ArrowRightLeft aria-hidden="true" />
            {salvando ? 'Registrando…' : 'Confirmar saída'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

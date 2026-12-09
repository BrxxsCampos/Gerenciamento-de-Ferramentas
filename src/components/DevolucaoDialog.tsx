import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { CornerDownLeft } from 'lucide-react'
import { useDados } from '@/context/dados'
import { formatarDataHora } from '@/lib/datas'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Movimentacao } from '@/types'

interface Props {
  movimentacao: Movimentacao | null
  aoFechar: () => void
}

export function DevolucaoDialog({ movimentacao, aoFechar }: Props) {
  const { dados, registrarDevolucao } = useDados()
  const [observacao, setObservacao] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    setObservacao('')
    setErro('')
    setSalvando(false)
  }, [movimentacao])

  const ferramenta = dados.ferramentas.find((f) => f.id === movimentacao?.ferramentaId)
  const mecanico = dados.mecanicos.find((m) => m.id === movimentacao?.mecanicoId)

  async function confirmar() {
    if (!movimentacao) return
    setSalvando(true)
    const resultado = await registrarDevolucao(movimentacao.id, observacao.trim())
    setSalvando(false)
    if (!resultado.ok) {
      setErro(resultado.erro ?? 'Não foi possível registrar a devolução.')
      return
    }
    toast.success(`Devolução registrada: ${ferramenta?.nome}.`)
    aoFechar()
  }

  return (
    <Dialog open={movimentacao !== null} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar devolução</DialogTitle>
          <DialogDescription>
            A data e a hora da devolução são gravadas no momento da confirmação.
          </DialogDescription>
        </DialogHeader>

        {movimentacao && (
          <div className="flex flex-col gap-4">
            <dl className="grid gap-3 rounded-xl bg-muted/60 p-3.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">Ferramenta</dt>
                <dd className="font-medium">{ferramenta?.nome}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Mecânico</dt>
                <dd className="font-medium">{mecanico?.nome}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Saída</dt>
                <dd className="font-medium tabular-nums">{formatarDataHora(movimentacao.saida)}</dd>
              </div>
            </dl>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="devolucao-observacao">Observação (opcional)</Label>
              <Input
                id="devolucao-observacao"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Ex.: devolvida com bateria carregada"
              />
            </div>

            {erro && (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {erro}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={confirmar} disabled={salvando}>
            <CornerDownLeft aria-hidden="true" />
            {salvando ? 'Registrando…' : 'Confirmar devolução'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useDados } from '@/context/dados'
import { SETORES } from '@/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CampoSelect } from '@/components/CampoSelect'

interface Props {
  aberto: boolean
  aoFechar: () => void
}

export function NovoMecanicoDialog({ aberto, aoFechar }: Props) {
  const { cadastrarMecanico } = useDados()
  const [nome, setNome] = useState('')
  const [matricula, setMatricula] = useState('')
  const [setor, setSetor] = useState(SETORES[0])
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!aberto) return
    setNome('')
    setMatricula('')
    setSetor(SETORES[0])
    setErro('')
  }, [aberto])

  async function confirmar() {
    if (!nome.trim()) {
      setErro('Informe o nome do mecânico.')
      return
    }
    if (!matricula.trim()) {
      setErro('Informe a matrícula.')
      return
    }
    setSalvando(true)
    const resultado = await cadastrarMecanico({ nome: nome.trim(), matricula: matricula.trim(), setor })
    setSalvando(false)
    if (!resultado.ok) {
      setErro(resultado.erro ?? 'Não foi possível cadastrar o mecânico.')
      return
    }
    toast.success(`Mecânico cadastrado: ${nome.trim()}.`)
    aoFechar()
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo mecânico</DialogTitle>
          <DialogDescription>Cadastre o profissional que poderá retirar ferramentas.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="mecanico-nome">Nome</Label>
            <Input
              id="mecanico-nome"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value)
                setErro('')
              }}
              placeholder="Ex.: André Pereira"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="mecanico-matricula">Matrícula</Label>
              <Input
                id="mecanico-matricula"
                value={matricula}
                onChange={(e) => {
                  setMatricula(e.target.value)
                  setErro('')
                }}
                placeholder="Ex.: 2304"
              />
            </div>
            <CampoSelect
              id="mecanico-setor"
              rotulo="Setor"
              valor={setor}
              aoMudar={setSetor}
              opcoes={SETORES.map((s) => ({ valor: s, rotulo: s }))}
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
          <Button onClick={confirmar} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Cadastrar mecânico'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

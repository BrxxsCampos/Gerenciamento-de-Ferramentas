import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useDados } from '@/context/dados'
import { CATEGORIAS } from '@/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CampoSelect } from '@/components/CampoSelect'

interface Props {
  aberto: boolean
  aoFechar: () => void
}

export function NovaFerramentaDialog({ aberto, aoFechar }: Props) {
  const { cadastrarFerramenta } = useDados()
  const [nome, setNome] = useState('')
  const [codigo, setCodigo] = useState('')
  const [categoria, setCategoria] = useState(CATEGORIAS[0])
  const [local, setLocal] = useState('')
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!aberto) return
    setNome('')
    setCodigo('')
    setCategoria(CATEGORIAS[0])
    setLocal('')
    setErro('')
  }, [aberto])

  async function confirmar() {
    if (!nome.trim()) {
      setErro('Informe o nome da ferramenta.')
      return
    }
    if (!codigo.trim()) {
      setErro('Informe o código de identificação.')
      return
    }
    setSalvando(true)
    const resultado = await cadastrarFerramenta({
      nome: nome.trim(),
      codigo: codigo.trim().toUpperCase(),
      categoria,
      local: local.trim() || 'Não informado',
    })
    setSalvando(false)
    if (!resultado.ok) {
      setErro(resultado.erro ?? 'Não foi possível cadastrar a ferramenta.')
      return
    }
    toast.success(`Ferramenta cadastrada: ${nome.trim()}.`)
    aoFechar()
  }

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova ferramenta</DialogTitle>
          <DialogDescription>Cadastre a ferramenta para poder registrar saídas e devoluções.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ferramenta-nome">Nome</Label>
            <Input
              id="ferramenta-nome"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value)
                setErro('')
              }}
              placeholder="Ex.: Torquímetro 3/8"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ferramenta-codigo">Código</Label>
              <Input
                id="ferramenta-codigo"
                value={codigo}
                onChange={(e) => {
                  setCodigo(e.target.value)
                  setErro('')
                }}
                placeholder="Ex.: TRQ-02"
              />
            </div>
            <CampoSelect
              id="ferramenta-categoria"
              rotulo="Categoria"
              valor={categoria}
              aoMudar={setCategoria}
              opcoes={CATEGORIAS.map((c) => ({ valor: c, rotulo: c }))}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ferramenta-local">Local de guarda</Label>
            <Input
              id="ferramenta-local"
              value={local}
              onChange={(e) => setLocal(e.target.value)}
              placeholder="Ex.: Armário A, gaveta 3"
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
            {salvando ? 'Salvando…' : 'Cadastrar ferramenta'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

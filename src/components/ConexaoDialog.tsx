import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { pendenciasDeConfiguracao } from '@/lib/supabase'

interface ConexaoDialogProps {
  aberto: boolean
  aoFechar: () => void
}

/** Explica o que falta para o aplicativo gravar as movimentações no banco. */
export function ConexaoDialog({ aberto, aoFechar }: ConexaoDialogProps) {
  const pendencias = pendenciasDeConfiguracao()

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Conectar ao banco de dados</DialogTitle>
          <DialogDescription>
            Com o banco conectado, as movimentações ficam gravadas e valem para todos os aparelhos da oficina.
          </DialogDescription>
        </DialogHeader>

        {pendencias.length > 0 ? (
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-muted-foreground">Faltam estas variáveis de ambiente:</p>
            <ul className="flex flex-col gap-1.5">
              {pendencias.map((item) => (
                <li key={item} className="rounded-lg bg-muted px-3 py-2 font-mono text-xs">
                  {item}
                </li>
              ))}
            </ul>
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-muted-foreground">
              <li>
                No painel do Supabase, abra o projeto e vá em <strong>Project Settings → API</strong>.
              </li>
              <li>
                Copie o <strong>Project URL</strong> e a chave pública <strong>anon</strong>.
              </li>
              <li>
                Cole nas variáveis de ambiente do projeto, com os nomes acima (ou em um arquivo{' '}
                <code>.env</code> na raiz; o modelo está no README).
              </li>
              <li>Gere a versão de novo: as variáveis são lidas no momento da compilação.</li>
            </ol>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            As variáveis estão definidas, mas o banco não respondeu. Confira se a URL e a chave pública são do
            mesmo projeto.
          </p>
        )}

        <DialogFooter>
          <Button onClick={aoFechar}>Entendi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

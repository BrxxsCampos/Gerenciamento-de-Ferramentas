export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatarHora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function mesmoDia(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  )
}

export function rotuloDia(iso: string): string {
  const data = new Date(iso)
  const agora = new Date()
  if (mesmoDia(data, agora)) return 'Hoje'
  const ontem = new Date(agora)
  ontem.setDate(agora.getDate() - 1)
  if (mesmoDia(data, ontem)) return 'Ontem'
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function duracao(inicio: string, fim?: string | null): string {
  const ms = (fim ? new Date(fim) : new Date()).getTime() - new Date(inicio).getTime()
  const minutos = Math.max(0, Math.floor(ms / 60000))
  if (minutos < 1) return 'menos de 1 min'
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas < 24) return resto > 0 ? `${horas} h ${resto} min` : `${horas} h`
  const dias = Math.floor(horas / 24)
  const horasResto = horas % 24
  return horasResto > 0 ? `${dias} d ${horasResto} h` : `${dias} d`
}

export function tempoRelativo(iso: string): string {
  return `há ${duracao(iso)}`
}

export function saidaDeHoje(iso: string): boolean {
  return mesmoDia(new Date(iso), new Date())
}

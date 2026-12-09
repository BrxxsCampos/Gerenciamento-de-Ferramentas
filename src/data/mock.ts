import type { Dados } from '@/types'

function horasAtras(horas: number): string {
  return new Date(Date.now() - horas * 3600000).toISOString()
}

export const dadosIniciais: Dados = {
  ferramentas: [
    { id: 'f1', nome: 'Torquímetro 1/2"', codigo: 'TRQ-01', categoria: 'Manual', local: 'Armário A, gaveta 2' },
    { id: 'f2', nome: 'Chave de impacto pneumática', codigo: 'PNM-04', categoria: 'Pneumática', local: 'Bancada 3' },
    { id: 'f3', nome: 'Multímetro digital', codigo: 'MED-02', categoria: 'Medição', local: 'Armário B, gaveta 1' },
    { id: 'f4', nome: 'Macaco hidráulico 3 t', codigo: 'ELE-01', categoria: 'Elevação', local: 'Box 2' },
    { id: 'f5', nome: 'Parafusadeira 18 V', codigo: 'ELE-07', categoria: 'Elétrica', local: 'Armário A, gaveta 5' },
    { id: 'f6', nome: 'Scanner automotivo', codigo: 'DIA-01', categoria: 'Diagnóstico', local: 'Sala técnica' },
    { id: 'f7', nome: 'Jogo de chaves combinadas', codigo: 'MAN-12', categoria: 'Manual', local: 'Painel 1' },
    { id: 'f8', nome: 'Serra tico-tico', codigo: 'ELE-09', categoria: 'Elétrica', local: 'Armário A, gaveta 4' },
  ],
  mecanicos: [
    { id: 'm1', nome: 'Carlos Mendes', matricula: '2041', setor: 'Motor' },
    { id: 'm2', nome: 'João Batista', matricula: '1873', setor: 'Freios' },
    { id: 'm3', nome: 'Rafael Souza', matricula: '2210', setor: 'Elétrica' },
    { id: 'm4', nome: 'Marcos Lima', matricula: '1955', setor: 'Suspensão' },
  ],
  movimentacoes: [
    {
      id: 'v1',
      ferramentaId: 'f1',
      mecanicoId: 'm1',
      saida: horasAtras(2.5),
      devolucao: null,
      observacaoSaida: 'Troca da correia do Gol placa QWE-2A11',
      observacaoDevolucao: '',
    },
    {
      id: 'v2',
      ferramentaId: 'f6',
      mecanicoId: 'm3',
      saida: horasAtras(1.2),
      devolucao: null,
      observacaoSaida: 'Leitura de falha no módulo de injeção',
      observacaoDevolucao: '',
    },
    {
      id: 'v3',
      ferramentaId: 'f4',
      mecanicoId: 'm2',
      saida: horasAtras(27),
      devolucao: null,
      observacaoSaida: 'Troca de pastilhas no elevador 2',
      observacaoDevolucao: '',
    },
    {
      id: 'v4',
      ferramentaId: 'f5',
      mecanicoId: 'm4',
      saida: horasAtras(5),
      devolucao: horasAtras(3.5),
      observacaoSaida: '',
      observacaoDevolucao: 'Devolvida com bateria carregada',
    },
    {
      id: 'v5',
      ferramentaId: 'f1',
      mecanicoId: 'm2',
      saida: horasAtras(30),
      devolucao: horasAtras(28),
      observacaoSaida: 'Aperto do cabeçote',
      observacaoDevolucao: '',
    },
    {
      id: 'v6',
      ferramentaId: 'f2',
      mecanicoId: 'm1',
      saida: horasAtras(52),
      devolucao: horasAtras(49),
      observacaoSaida: '',
      observacaoDevolucao: '',
    },
    {
      id: 'v7',
      ferramentaId: 'f3',
      mecanicoId: 'm3',
      saida: horasAtras(8),
      devolucao: horasAtras(6.5),
      observacaoSaida: 'Teste da bateria',
      observacaoDevolucao: '',
    },
    {
      id: 'v8',
      ferramentaId: 'f6',
      mecanicoId: 'm1',
      saida: horasAtras(74),
      devolucao: horasAtras(70),
      observacaoSaida: '',
      observacaoDevolucao: 'Cabo guardado no estojo',
    },
  ],
}

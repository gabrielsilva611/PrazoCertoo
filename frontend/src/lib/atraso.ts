const OFFSET_BRASIL_MS = 3 * 60 * 60 * 1000
const DIA_EM_MS = 1000 * 60 * 60 * 24

// Mesma lógica de fuso do backend (parcelaUtil.diasEmAtraso): compara dia
// local de Brasília, não o instante exato, pra não cravar o dia errado perto
// da virada da meia-noite.
export function diasEmAtraso(vencimento: string, agora: Date = new Date()): number {
  const hoje = new Date(agora.getTime() - OFFSET_BRASIL_MS).toISOString().slice(0, 10)
  const venc = vencimento.slice(0, 10)
  return Math.floor((new Date(hoje).getTime() - new Date(venc).getTime()) / DIA_EM_MS)
}

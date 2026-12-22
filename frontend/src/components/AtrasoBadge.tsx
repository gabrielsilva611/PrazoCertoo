// RF12: destaca visualmente quando um atraso já é "crítico" (30+ dias), pra
// o dono bater o olho em quem precisa de atenção sem abrir cada cliente.
const LIMITE_CRITICO_DIAS = 30

export function AtrasoBadge({ dias }: { dias: number | null | undefined }) {
  if (!dias || dias <= 0) return null

  const critico = dias >= LIMITE_CRITICO_DIAS
  const classe = critico ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400'
  const rotulo = critico ? `Atraso crítico · ${dias}d` : `Atraso · ${dias}d`

  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${classe}`}>
      {rotulo}
    </span>
  )
}

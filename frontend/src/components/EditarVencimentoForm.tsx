import { useState, type FormEvent } from 'react'
import { FormField, estiloInput } from './FormField'
import { api, ApiError } from '../lib/api'

interface EditarVencimentoFormProps {
  vendaId: string
  numero: number
  vencimentoAtual: string
  aoSucesso: () => void
  aoCancelar: () => void
}

// Corrige o vencimento de uma parcela em caso de erro no cadastro da venda.
export function EditarVencimentoForm({
  vendaId,
  numero,
  vencimentoAtual,
  aoSucesso,
  aoCancelar,
}: EditarVencimentoFormProps) {
  const [vencimento, setVencimento] = useState(vencimentoAtual.slice(0, 10))
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function aoSubmeter(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setSalvando(true)
    try {
      await api.patch(`/vendas/${vendaId}/parcelas/${numero}/vencimento`, { vencimento })
      aoSucesso()
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível atualizar a data.')
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={aoSubmeter} className="flex flex-col gap-4">
      <FormField rotulo="Novo vencimento" id={`vencimento-${vendaId}-${numero}`} obrigatorio>
        <input
          id={`vencimento-${vendaId}-${numero}`}
          required
          type="date"
          value={vencimento}
          onChange={(e) => setVencimento(e.target.value)}
          className={estiloInput}
        />
      </FormField>

      {erro && <p className="text-sm text-red-400">{erro}</p>}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={aoCancelar}
          className="rounded-lg border border-brand-border px-4 py-2 text-sm text-brand-text transition hover:border-brand-accent"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={salvando}
          className="rounded-lg bg-brand-accent px-4 py-2 text-sm font-medium text-brand-accent-foreground transition hover:bg-brand-accent-hover disabled:opacity-60"
        >
          {salvando ? 'Salvando...' : 'Salvar nova data'}
        </button>
      </div>
    </form>
  )
}

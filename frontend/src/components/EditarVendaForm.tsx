import { useState, type FormEvent } from 'react'
import { FormField, estiloInput } from './FormField'
import { api, ApiError } from '../lib/api'

interface EditarVendaFormProps {
  vendaId: string
  descricaoAtual: string | null
  observacoesAtual: string | null
  aoSucesso: () => void
  aoCancelar: () => void
}

// Corrige a descrição/observações de uma venda cadastrada errada.
export function EditarVendaForm({
  vendaId,
  descricaoAtual,
  observacoesAtual,
  aoSucesso,
  aoCancelar,
}: EditarVendaFormProps) {
  const [descricao, setDescricao] = useState(descricaoAtual ?? '')
  const [observacoes, setObservacoes] = useState(observacoesAtual ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function aoSubmeter(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setSalvando(true)
    try {
      await api.put(`/vendas/${vendaId}`, { descricao, observacoes })
      aoSucesso()
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível atualizar a venda.')
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={aoSubmeter} className="flex flex-col gap-4">
      <FormField rotulo="Descrição" id={`descricao-${vendaId}`}>
        <input
          id={`descricao-${vendaId}`}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          className={estiloInput}
        />
      </FormField>

      <FormField rotulo="Observações" id={`observacoes-${vendaId}`}>
        <textarea
          id={`observacoes-${vendaId}`}
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          rows={3}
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
          {salvando ? 'Salvando...' : 'Salvar alterações'}
        </button>
      </div>
    </form>
  )
}

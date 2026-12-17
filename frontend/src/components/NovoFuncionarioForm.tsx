import { useState, type FormEvent } from 'react'
import { FormField, estiloInput } from './FormField'
import { PERMISSOES_FUNCIONARIO } from '../lib/permissoes'
import { api, ApiError } from '../lib/api'
import type { Funcionario, PermissoesFuncionario } from '../types'

const PERMISSOES_VAZIAS: PermissoesFuncionario = {
  podeVerRelatorios: false,
  podeGerenciarEstoque: false,
  podeGerenciarConfiguracoes: false,
  podeExcluirCadastros: false,
}

interface NovoFuncionarioFormProps {
  aoCriar: (funcionario: Funcionario) => void
  aoCancelar: () => void
}

export function NovoFuncionarioForm({ aoCriar, aoCancelar }: NovoFuncionarioFormProps) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [permissoes, setPermissoes] = useState<PermissoesFuncionario>(PERMISSOES_VAZIAS)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function aoSubmeter(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setSalvando(true)
    try {
      const resposta = await api.post<{ funcionario: Funcionario }>('/funcionarios', {
        nome,
        email,
        senha,
        ...permissoes,
      })
      aoCriar(resposta.funcionario)
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível cadastrar o funcionário.')
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={aoSubmeter} className="flex flex-col gap-4">
      <FormField rotulo="Nome" id="novoFuncionarioNome" obrigatorio>
        <input
          id="novoFuncionarioNome"
          required
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className={estiloInput}
        />
      </FormField>

      <FormField rotulo="E-mail" id="novoFuncionarioEmail" obrigatorio>
        <input
          id="novoFuncionarioEmail"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={estiloInput}
        />
      </FormField>

      <FormField rotulo="Senha" id="novoFuncionarioSenha" obrigatorio>
        <input
          id="novoFuncionarioSenha"
          type="password"
          required
          minLength={8}
          placeholder="Mínimo de 8 caracteres"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className={estiloInput}
        />
      </FormField>

      <div>
        <p className="text-xs uppercase tracking-wide text-brand-muted">O que ele pode fazer</p>
        <div className="mt-2 flex flex-col gap-2">
          {PERMISSOES_FUNCIONARIO.map((p) => (
            <label key={p.chave} className="flex items-start gap-2 text-sm text-brand-text">
              <input
                type="checkbox"
                checked={permissoes[p.chave]}
                onChange={(e) => setPermissoes((atual) => ({ ...atual, [p.chave]: e.target.checked }))}
                className="mt-0.5 h-4 w-4 cursor-pointer accent-brand-accent"
              />
              <span>
                {p.rotulo}
                <span className="block text-xs text-brand-muted">{p.descricao}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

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
          {salvando ? 'Salvando...' : 'Cadastrar funcionário'}
        </button>
      </div>
    </form>
  )
}

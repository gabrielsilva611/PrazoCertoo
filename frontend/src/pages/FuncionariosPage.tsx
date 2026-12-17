import { useEffect, useState } from 'react'
import { AppLayout } from '../components/AppLayout'
import { Modal } from '../components/Modal'
import { NovoFuncionarioForm } from '../components/NovoFuncionarioForm'
import { api, ApiError } from '../lib/api'
import { PERMISSOES_FUNCIONARIO } from '../lib/permissoes'
import type { Funcionario, PermissoesFuncionario } from '../types'

type Campo = keyof PermissoesFuncionario | 'ativo'

export function FuncionariosPage() {
  const [funcionarios, setFuncionarios] = useState<Funcionario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [modalAberto, setModalAberto] = useState(false)

  useEffect(() => {
    api
      .get<{ funcionarios: Funcionario[] }>('/funcionarios')
      .then((r) => setFuncionarios(r.funcionarios))
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar os funcionários.'))
      .finally(() => setCarregando(false))
  }, [])

  // Otimista: a tela já reflete o clique, e volta atrás se o PATCH falhar.
  async function alternar(funcionario: Funcionario, campo: Campo) {
    const valorAnterior = funcionario[campo]
    setFuncionarios((atual) =>
      atual.map((f) => (f.id === funcionario.id ? { ...f, [campo]: !valorAnterior } : f)),
    )
    try {
      await api.patch(`/funcionarios/${funcionario.id}`, { [campo]: !valorAnterior })
    } catch {
      setFuncionarios((atual) =>
        atual.map((f) => (f.id === funcionario.id ? { ...f, [campo]: valorAnterior } : f)),
      )
    }
  }

  return (
    <AppLayout>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-text">Funcionários</h1>
          <p className="text-sm text-brand-muted">Quem tem acesso ao sistema, e o que cada um pode fazer</p>
        </div>
        <button
          onClick={() => setModalAberto(true)}
          className="rounded-lg bg-brand-accent px-4 py-2 text-sm font-medium text-brand-accent-foreground hover:bg-brand-accent-hover"
        >
          + Novo Funcionário
        </button>
      </div>

      <div className="mt-6 overflow-x-auto rounded-lg border border-brand-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-bg text-xs uppercase tracking-wide text-brand-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Funcionário</th>
              <th className="px-4 py-3 font-medium">Status</th>
              {PERMISSOES_FUNCIONARIO.map((p) => (
                <th key={p.chave} className="px-4 py-3 text-center font-medium" title={p.descricao}>
                  {p.rotulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {carregando && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-brand-muted">
                  Carregando...
                </td>
              </tr>
            )}

            {!carregando && erro && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-red-400">
                  {erro}
                </td>
              </tr>
            )}

            {!carregando && !erro && funcionarios.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-brand-muted">
                  Nenhum funcionário cadastrado ainda.
                </td>
              </tr>
            )}

            {funcionarios.map((funcionario) => (
              <tr key={funcionario.id} className="border-t border-brand-border">
                <td className="px-4 py-3">
                  <p className="font-medium text-brand-text">{funcionario.nome}</p>
                  <p className="text-xs text-brand-muted">{funcionario.email}</p>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => alternar(funcionario, 'ativo')}
                    className={
                      funcionario.ativo
                        ? 'rounded-full bg-brand-accent/15 px-2.5 py-0.5 text-xs font-medium text-brand-accent'
                        : 'rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-medium text-red-400'
                    }
                  >
                    {funcionario.ativo ? 'Ativo' : 'Desativado'}
                  </button>
                </td>
                {PERMISSOES_FUNCIONARIO.map((p) => (
                  <td key={p.chave} className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={funcionario[p.chave]}
                      onChange={() => alternar(funcionario, p.chave)}
                      aria-label={`${p.rotulo} — ${funcionario.nome}`}
                      className="h-4 w-4 cursor-pointer accent-brand-accent"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalAberto && (
        <Modal titulo="Novo Funcionário" onFechar={() => setModalAberto(false)}>
          <NovoFuncionarioForm
            aoCriar={(novo) => {
              setFuncionarios((atual) => [...atual, novo])
              setModalAberto(false)
            }}
            aoCancelar={() => setModalAberto(false)}
          />
        </Modal>
      )}
    </AppLayout>
  )
}

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { FuncionariosPage } from './FuncionariosPage'

const usuario = { id: '1', nome: 'Gabriel', email: 'g@teste.com', perfil: 'DONO', corDestaque: '#22c55e' }

vi.mock('../AuthContext', () => ({
  useAuth: () => ({ usuario, sair: vi.fn() }),
}))

const mockGet = vi.fn()
const mockPost = vi.fn()
const mockPatch = vi.fn()
vi.mock('../lib/api', async () => {
  const real = await vi.importActual<typeof import('../lib/api')>('../lib/api')
  return {
    ...real,
    api: {
      get: (...args: unknown[]) => mockGet(...args),
      post: (...args: unknown[]) => mockPost(...args),
      patch: (...args: unknown[]) => mockPatch(...args),
    },
  }
})

const funcionarioBase = {
  id: 'f1',
  nome: 'João Funcionário',
  email: 'joao@teste.com',
  perfil: 'FUNCIONARIO' as const,
  ativo: true,
  podeVerRelatorios: false,
  podeGerenciarEstoque: false,
  podeGerenciarConfiguracoes: false,
  podeExcluirCadastros: false,
}

function renderizar() {
  return render(
    <MemoryRouter>
      <FuncionariosPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockGet.mockReset()
  mockPost.mockReset()
  mockPatch.mockReset()
})

describe('FuncionariosPage', () => {
  it('lista os funcionários carregados', async () => {
    mockGet.mockResolvedValue({ funcionarios: [funcionarioBase] })
    renderizar()

    expect(await screen.findByText('João Funcionário')).toBeInTheDocument()
    expect(screen.getByText('Ativo')).toBeInTheDocument()
  })

  it('mostra mensagem quando não há funcionários', async () => {
    mockGet.mockResolvedValue({ funcionarios: [] })
    renderizar()

    expect(await screen.findByText('Nenhum funcionário cadastrado ainda.')).toBeInTheDocument()
  })

  it('alterna uma permissão ao clicar no checkbox (PATCH otimista)', async () => {
    mockGet.mockResolvedValue({ funcionarios: [funcionarioBase] })
    mockPatch.mockResolvedValue({})
    const user = userEvent.setup()
    renderizar()

    const checkbox = await screen.findByLabelText('Dashboard e Relatórios — João Funcionário')
    expect(checkbox).not.toBeChecked()

    await user.click(checkbox)

    expect(checkbox).toBeChecked()
    expect(mockPatch).toHaveBeenCalledWith('/funcionarios/f1', { podeVerRelatorios: true })
  })

  it('desfaz o toggle se o PATCH falhar', async () => {
    mockGet.mockResolvedValue({ funcionarios: [funcionarioBase] })
    mockPatch.mockRejectedValue(new Error('falhou'))
    const user = userEvent.setup()
    renderizar()

    const checkbox = await screen.findByLabelText('Dashboard e Relatórios — João Funcionário')
    await user.click(checkbox)

    await waitFor(() => expect(checkbox).not.toBeChecked())
  })

  it('abre o modal, cadastra um funcionário e adiciona na lista', async () => {
    mockGet.mockResolvedValue({ funcionarios: [] })
    mockPost.mockResolvedValue({ funcionario: { ...funcionarioBase, id: 'f2', nome: 'Nova Pessoa' } })
    const user = userEvent.setup()
    renderizar()

    await screen.findByText('Nenhum funcionário cadastrado ainda.')
    await user.click(screen.getByRole('button', { name: '+ Novo Funcionário' }))

    await user.type(screen.getByLabelText(/Nome/), 'Nova Pessoa')
    await user.type(screen.getByLabelText(/E-mail/), 'nova@teste.com')
    await user.type(screen.getByLabelText(/Senha/), 'senha12345')
    await user.click(screen.getByRole('button', { name: 'Cadastrar funcionário' }))

    expect(mockPost).toHaveBeenCalledWith('/funcionarios', {
      nome: 'Nova Pessoa',
      email: 'nova@teste.com',
      senha: 'senha12345',
      podeVerRelatorios: false,
      podeGerenciarEstoque: false,
      podeGerenciarConfiguracoes: false,
      podeExcluirCadastros: false,
    })
    expect(await screen.findByText('Nova Pessoa')).toBeInTheDocument()
  })
})

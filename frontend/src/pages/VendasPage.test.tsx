import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VendasPage } from './VendasPage'

const usuario = { id: '1', nome: 'Gabriel', email: 'g@teste.com', perfil: 'DONO', corDestaque: '#22c55e' }

vi.mock('../AuthContext', () => ({
  useAuth: () => ({ usuario, sair: vi.fn() }),
}))

const mockGet = vi.fn()
const mockPut = vi.fn()
const mockPatch = vi.fn()
vi.mock('../lib/api', async () => {
  const real = await vi.importActual<typeof import('../lib/api')>('../lib/api')
  return {
    ...real,
    api: {
      get: (...args: unknown[]) => mockGet(...args),
      put: (...args: unknown[]) => mockPut(...args),
      patch: (...args: unknown[]) => mockPatch(...args),
    },
  }
})

const vendaBase = {
  id: 'v1',
  clienteId: 'c1',
  cliente: { id: 'c1', nome: 'João Cliente' },
  descricao: 'iphone 15 pro',
  observacoes: null,
  valorTotal: '200',
  numParcelas: 1,
  dataInicio: '2026-01-01',
  criadoEm: '2026-01-01T00:00:00.000Z',
  parcelas: [
    {
      id: 'p1',
      numero: 1,
      valor: '200',
      saldoDevedor: '200',
      vencimento: '2026-02-01',
      pagoEm: null,
      status: 'PENDENTE' as const,
    },
  ],
}

function renderizar() {
  return render(
    <MemoryRouter>
      <VendasPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockGet.mockReset()
  mockPut.mockReset()
  mockPatch.mockReset()
})

describe('VendasPage', () => {
  it('lista as vendas carregadas', async () => {
    mockGet.mockResolvedValue({ vendas: [vendaBase] })
    renderizar()

    expect(await screen.findByText('João Cliente')).toBeInTheDocument()
    expect(screen.getByText('iphone 15 pro')).toBeInTheDocument()
  })

  it('parcelas ficam escondidas até expandir a venda', async () => {
    mockGet.mockResolvedValue({ vendas: [vendaBase] })
    renderizar()

    await screen.findByText('João Cliente')
    expect(screen.queryByText('Editar data')).not.toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByTitle('Ver parcelas'))

    expect(await screen.findByText('Editar data')).toBeInTheDocument()
    expect(screen.getByText('Registrar pagamento')).toBeInTheDocument()
  })

  it('edita descrição e observações da venda', async () => {
    mockGet.mockResolvedValue({ vendas: [vendaBase] })
    mockPut.mockResolvedValue({ venda: { ...vendaBase, descricao: 'iPhone 15 Pro Max' } })
    renderizar()

    await screen.findByText('João Cliente')
    const user = userEvent.setup()
    await user.click(screen.getByTitle('Corrigir descrição/observações desta venda'))

    const campoDescricao = screen.getByLabelText('Descrição')
    await user.clear(campoDescricao)
    await user.type(campoDescricao, 'iPhone 15 Pro Max')
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    expect(mockPut).toHaveBeenCalledWith('/vendas/v1', { descricao: 'iPhone 15 Pro Max', observacoes: '' })
  })

  it('abre o formulário de editar data de uma parcela', async () => {
    mockGet.mockResolvedValue({ vendas: [vendaBase] })
    renderizar()

    await screen.findByText('João Cliente')
    const user = userEvent.setup()
    await user.click(screen.getByTitle('Ver parcelas'))
    await user.click(await screen.findByTitle('Corrigir a data de vencimento'))

    expect(screen.getByRole('button', { name: 'Salvar nova data' })).toBeInTheDocument()
  })

  it('mostra "Nenhuma venda registrada ainda" quando a lista vem vazia', async () => {
    mockGet.mockResolvedValue({ vendas: [] })
    renderizar()

    expect(await screen.findByText('Nenhuma venda registrada ainda.')).toBeInTheDocument()
  })
})

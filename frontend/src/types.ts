export type Perfil = 'DONO' | 'FUNCIONARIO'

// Áreas que o Dono pode liberar por funcionário — o próprio Dono sempre tem
// acesso, essas flags só valem (e só aparecem como true) pro perfil Funcionário.
export interface PermissoesFuncionario {
  podeVerRelatorios: boolean
  podeGerenciarEstoque: boolean
  podeGerenciarConfiguracoes: boolean
  podeExcluirCadastros: boolean
}

export interface Usuario extends PermissoesFuncionario {
  id: string
  nome: string
  email: string
  perfil: Perfil
  corDestaque: string
}

export interface LoginResponse {
  token: string
  usuario: Usuario
}

export interface Funcionario extends PermissoesFuncionario {
  id: string
  nome: string
  email: string
  perfil: Perfil
  ativo: boolean
  criadoEm: string
}

export interface DadosNovoFuncionario extends Partial<PermissoesFuncionario> {
  nome: string
  email: string
  senha: string
}

export type Score = 'BOM_PAGADOR' | 'IRREGULAR' | 'INADIMPLENTE'

// Campos que toda rota retorna (vem direto do banco).
export interface ClienteBasico {
  id: string
  nome: string
  telefone: string
  email: string | null
  cpf: string | null
  observacoes: string | null
  ativo: boolean
  criadoEm: string
}

// GET /clientes calcula o score sob demanda — outras rotas que trazem o
// cliente aninhado (ex: GET /vendas) NÃO têm esse campo, por isso é um tipo
// separado em vez de só marcar `score` como opcional em todo lugar.
export interface Cliente extends ClienteBasico {
  score: Score
  maiorAtrasoDias: number | null
}

export type StatusParcela = 'PENDENTE' | 'PAGO' | 'ATRASADO'

export interface HistoricoPagamento {
  id: string
  valorPago: string
  percentualJuros: string | null
  saldoAnterior: string
  saldoNovo: string
  observacoes: string | null
  criadoEm: string
}

export interface Parcela {
  id: string
  numero: number
  valor: string
  saldoDevedor: string
  vencimento: string
  pagoEm: string | null
  status: StatusParcela
  historicoPagamentos?: HistoricoPagamento[]
}

export interface Indicadores {
  totalAReceber: { valor: number; quantidade: number }
  vencimentosHoje: { valor: number; quantidade: number }
  emAtraso: { valor: number; clientes: number }
  vencimentosProximos7Dias: { valor: number; quantidade: number }
  recebidoNoMes: number
  clientesInadimplentes: number
}

export interface Categoria {
  id: string
  nome: string
  descricao: string | null
}

export interface Fornecedor {
  id: string
  nome: string
  contato: string | null
}

export interface Produto {
  id: string
  categoriaId: string | null
  nome: string
  unidade: string
  precoCusto: string
  precoVenda: string
  saldoAtual: number
  estoqueMinimo: number
  ativo: boolean
  capitalImobilizado: number
}

export type TipoMovimentacao = 'ENTRADA' | 'SAIDA' | 'AJUSTE' | 'INVENTARIO'

export interface MovimentacaoEstoque {
  id: string
  produtoId: string
  fornecedorId: string | null
  tipo: TipoMovimentacao
  quantidade: number
  saldoAnterior: number
  saldoPosterior: number
  motivo: string | null
  criadoEm: string
}

export interface HistoricoEdicaoVenda {
  id: string
  descricaoAnterior: string | null
  descricaoNova: string | null
  observacoesAnterior: string | null
  observacoesNova: string | null
  criadoEm: string
}

export interface Venda {
  id: string
  clienteId: string
  cliente?: ClienteBasico
  descricao: string | null
  observacoes: string | null
  valorTotal: string
  numParcelas: number
  dataInicio: string
  criadoEm: string
  parcelas: Parcela[]
  historicoEdicoes?: HistoricoEdicaoVenda[]
}

export interface HistoricoCobranca {
  id: string
  parcelaId: string | null
  mensagem: string
  canal: string
  enviadoEm: string
}

// GET /clientes/:id — histórico completo (RF06), além do que ClienteBasico já traz.
export interface ClienteDetalhe extends ClienteBasico {
  score: Score
  vendas: Venda[]
  historicoCobrancas: HistoricoCobranca[]
}

export interface DadosProduto {
  nome: string
  unidade: string
  categoriaId?: string | null
  precoCusto: number
  precoVenda: number
  estoqueMinimo: number
}

export interface DadosCliente {
  nome: string
  telefone: string
  email?: string
  cpf?: string
  observacoes?: string
}

export type StatusInventario = 'ABERTO' | 'CONCLUIDO'

export interface InventarioResumo {
  id: string
  status: StatusInventario
  iniciadoEm: string
  concluidoEm: string | null
}

export interface InventarioItem {
  id: string
  produtoId: string
  produto: Produto
  saldoSistema: number
  saldoFisico: number
  diferenca: number
  justificativa: string | null
}

export interface InventarioDetalhe extends InventarioResumo {
  itens: InventarioItem[]
}

export interface RelatorioVendas {
  vendas: Venda[]
  totalVendido: number
  totalAcordos: number
}

export interface InadimplenciaCliente {
  clienteId: string
  nome: string
  totalPendente: number
  totalAtrasado: number
  parcelasPendentes: number
  parcelasAtrasadas: number
}

export interface RelatorioInadimplencia {
  clientes: InadimplenciaCliente[]
  totalEmAberto: number
  totalAtrasado: number
}

export interface RelatorioEstoque {
  produtos: Produto[]
  totalCapitalImobilizado: number
  totalAbaixoDoMinimo: number
}

import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCog, ChevronDown, ChevronRight, History, Pencil, Undo2, Wallet } from 'lucide-react'
import { AppLayout } from '../components/AppLayout'
import { AtrasoBadge } from '../components/AtrasoBadge'
import { EditarVencimentoForm } from '../components/EditarVencimentoForm'
import { EditarVendaForm } from '../components/EditarVendaForm'
import { Modal } from '../components/Modal'
import { RegistrarPagamentoForm } from '../components/RegistrarPagamentoForm'
import { StatusParcelaBadge } from '../components/StatusParcelaBadge'
import { api, ApiError } from '../lib/api'
import { diasEmAtraso } from '../lib/atraso'
import type { HistoricoPagamento, Venda } from '../types'

const formatoMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const formatoData = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' })
const formatoDataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function VendasPage() {
  const [vendas, setVendas] = useState<Venda[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [expandidas, setExpandidas] = useState<Set<string>>(new Set())
  const [desfazendoPagamento, setDesfazendoPagamento] = useState<string | null>(null)

  const [vendaEditando, setVendaEditando] = useState<Venda | null>(null)
  const [historicoEdicaoAberto, setHistoricoEdicaoAberto] = useState<Venda | null>(null)
  const [vencimentoAberto, setVencimentoAberto] = useState<{
    vendaId: string
    numero: number
    vencimentoAtual: string
    descricaoVenda: string
  } | null>(null)
  const [pagamentoAberto, setPagamentoAberto] = useState<{
    vendaId: string
    numero: number
    saldoDevedor: string
    descricaoVenda: string
  } | null>(null)
  const [historicoPagamentoAberto, setHistoricoPagamentoAberto] = useState<{
    descricaoVenda: string
    historico: HistoricoPagamento[]
  } | null>(null)

  function carregar() {
    api
      .get<{ vendas: Venda[] }>('/vendas')
      .then((resposta) => setVendas(resposta.vendas))
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar as vendas.'))
      .finally(() => setCarregando(false))
  }

  useEffect(carregar, [])

  function alternarExpandida(vendaId: string) {
    setExpandidas((atual) => {
      const novo = new Set(atual)
      if (novo.has(vendaId)) {
        novo.delete(vendaId)
      } else {
        novo.add(vendaId)
      }
      return novo
    })
  }

  async function aoDesfazerPagamento(vendaId: string, numero: number) {
    if (!window.confirm('Desfazer este pagamento? O saldo devedor volta ao valor original da parcela.')) return
    const chave = `${vendaId}-${numero}`
    setDesfazendoPagamento(chave)
    try {
      await api.patch(`/vendas/${vendaId}/parcelas/${numero}/desfazer-pagamento`)
      carregar()
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível desfazer o pagamento.')
    } finally {
      setDesfazendoPagamento(null)
    }
  }

  return (
    <AppLayout>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-text">Vendas a Prazo</h1>
          <p className="text-sm text-brand-muted">{vendas.length} acordos registrados</p>
        </div>
        <Link
          to="/vendas/novo"
          className="rounded-lg bg-brand-accent px-4 py-2 text-sm font-medium text-brand-accent-foreground hover:bg-brand-accent-hover"
        >
          + Nova Venda
        </Link>
      </div>

      {erro && <p className="mt-4 text-sm text-red-400">{erro}</p>}

      <div className="mt-6 overflow-x-auto rounded-lg border border-brand-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-bg text-xs uppercase tracking-wide text-brand-muted">
            <tr>
              <th className="px-4 py-3 font-medium"></th>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Descrição</th>
              <th className="px-4 py-3 font-medium">Valor total</th>
              <th className="px-4 py-3 font-medium">Parcelas</th>
              <th className="px-4 py-3 font-medium">Em atraso</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {carregando && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-brand-muted">
                  Carregando...
                </td>
              </tr>
            )}
            {!carregando && vendas.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-brand-muted">
                  Nenhuma venda registrada ainda.
                </td>
              </tr>
            )}
            {vendas.map((venda) => {
              const atrasadas = venda.parcelas.filter((p) => p.status === 'ATRASADO').length
              const descricaoVenda = venda.descricao || `venda de ${venda.cliente?.nome ?? 'cliente'}`
              const expandida = expandidas.has(venda.id)
              return (
                <Fragment key={venda.id}>
                  <tr className="border-t border-brand-border">
                    <td className="px-2 py-3">
                      <button
                        onClick={() => alternarExpandida(venda.id)}
                        title="Ver parcelas"
                        className="rounded p-1 text-brand-muted hover:text-brand-text"
                      >
                        {expandida ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </td>
                    <td className="px-4 py-3">{venda.cliente?.nome ?? '—'}</td>
                    <td className="px-4 py-3 text-brand-muted">{venda.descricao || '—'}</td>
                    <td className="px-4 py-3">{formatoMoeda.format(Number(venda.valorTotal))}</td>
                    <td className="px-4 py-3 text-brand-muted">
                      {venda.numParcelas}x · desde {formatoData.format(new Date(venda.dataInicio))}
                    </td>
                    <td className="px-4 py-3">
                      {atrasadas > 0 ? (
                        <span className="text-red-400">{atrasadas}</span>
                      ) : (
                        <span className="text-brand-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {!!venda.historicoEdicoes?.length && (
                          <button
                            onClick={() => setHistoricoEdicaoAberto(venda)}
                            title="Ver histórico de edições desta venda"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border px-2 py-1.5 text-xs font-medium text-brand-text transition hover:border-brand-accent"
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setVendaEditando(venda)}
                          title="Corrigir descrição/observações desta venda"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border px-3 py-1.5 text-xs font-medium text-brand-text transition hover:border-brand-accent"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandida && (
                    <tr key={`${venda.id}-parcelas`} className="border-t border-brand-border bg-brand-bg/50">
                      <td colSpan={7} className="px-4 py-3">
                        <table className="w-full text-left text-sm">
                          <thead className="text-xs uppercase tracking-wide text-brand-muted">
                            <tr>
                              <th className="px-2 py-2 font-medium">Parcela</th>
                              <th className="px-2 py-2 font-medium">Saldo devedor</th>
                              <th className="px-2 py-2 font-medium">Vencimento</th>
                              <th className="px-2 py-2 font-medium">Status</th>
                              <th className="px-2 py-2 font-medium"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {venda.parcelas.map((parcela) => (
                              <tr key={parcela.id} className="border-t border-brand-border">
                                <td className="px-2 py-2">{formatoMoeda.format(Number(parcela.valor))}</td>
                                <td className="px-2 py-2">
                                  {parcela.status === 'PAGO' ? (
                                    <span className="text-brand-muted">—</span>
                                  ) : (
                                    formatoMoeda.format(Number(parcela.saldoDevedor))
                                  )}
                                </td>
                                <td className="px-2 py-2 text-brand-muted">
                                  {formatoData.format(new Date(parcela.vencimento))}
                                </td>
                                <td className="px-2 py-2">
                                  <div className="flex items-center gap-2">
                                    <StatusParcelaBadge status={parcela.status} />
                                    {parcela.status === 'ATRASADO' && (
                                      <AtrasoBadge dias={diasEmAtraso(parcela.vencimento)} />
                                    )}
                                  </div>
                                </td>
                                <td className="px-2 py-2">
                                  <div className="flex items-center justify-end gap-2">
                                    {!!parcela.historicoPagamentos?.length && (
                                      <button
                                        onClick={() =>
                                          setHistoricoPagamentoAberto({
                                            descricaoVenda,
                                            historico: parcela.historicoPagamentos!,
                                          })
                                        }
                                        title="Ver histórico de pagamentos desta parcela"
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border px-2 py-1.5 text-xs font-medium text-brand-text transition hover:border-brand-accent"
                                      >
                                        <History className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() =>
                                        setVencimentoAberto({
                                          vendaId: venda.id,
                                          numero: parcela.numero,
                                          vencimentoAtual: parcela.vencimento,
                                          descricaoVenda,
                                        })
                                      }
                                      title="Corrigir a data de vencimento"
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border px-2 py-1.5 text-xs font-medium text-brand-text transition hover:border-brand-accent"
                                    >
                                      <CalendarCog className="h-3.5 w-3.5" />
                                      Editar data
                                    </button>
                                    {parcela.status === 'PAGO' ? (
                                      <button
                                        onClick={() => aoDesfazerPagamento(venda.id, parcela.numero)}
                                        disabled={desfazendoPagamento === `${venda.id}-${parcela.numero}`}
                                        title="Desfazer este pagamento, caso tenha sido marcado por engano"
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-brand-border px-2 py-1.5 text-xs font-medium text-brand-text transition hover:border-red-400 hover:text-red-400 disabled:opacity-60"
                                      >
                                        <Undo2 className="h-3.5 w-3.5" />
                                        {desfazendoPagamento === `${venda.id}-${parcela.numero}`
                                          ? 'Desfazendo...'
                                          : 'Desfazer pagamento'}
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() =>
                                          setPagamentoAberto({
                                            vendaId: venda.id,
                                            numero: parcela.numero,
                                            saldoDevedor: parcela.saldoDevedor,
                                            descricaoVenda,
                                          })
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-2 py-1.5 text-xs font-medium text-brand-accent-foreground transition hover:bg-brand-accent-hover"
                                      >
                                        <Wallet className="h-3.5 w-3.5" />
                                        Registrar pagamento
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {vendaEditando && (
        <Modal
          titulo={`Editar venda — ${vendaEditando.descricao || vendaEditando.cliente?.nome || ''}`}
          onFechar={() => setVendaEditando(null)}
        >
          <EditarVendaForm
            vendaId={vendaEditando.id}
            descricaoAtual={vendaEditando.descricao}
            observacoesAtual={vendaEditando.observacoes}
            aoSucesso={() => {
              setVendaEditando(null)
              carregar()
            }}
            aoCancelar={() => setVendaEditando(null)}
          />
        </Modal>
      )}

      {historicoEdicaoAberto && (
        <Modal
          titulo={`Histórico de edições — ${historicoEdicaoAberto.descricao || historicoEdicaoAberto.cliente?.nome || ''}`}
          onFechar={() => setHistoricoEdicaoAberto(null)}
        >
          <div className="flex flex-col gap-3">
            {historicoEdicaoAberto.historicoEdicoes?.map((h) => (
              <div key={h.id} className="rounded-lg border border-brand-border bg-brand-bg p-3 text-sm">
                <p className="text-xs text-brand-muted">{formatoDataHora.format(new Date(h.criadoEm))}</p>
                {h.descricaoAnterior !== h.descricaoNova && (
                  <p className="mt-1">
                    Descrição: <span className="text-brand-muted">{h.descricaoAnterior || '—'}</span> →{' '}
                    {h.descricaoNova || '—'}
                  </p>
                )}
                {h.observacoesAnterior !== h.observacoesNova && (
                  <p className="mt-1">
                    Observações: <span className="text-brand-muted">{h.observacoesAnterior || '—'}</span> →{' '}
                    {h.observacoesNova || '—'}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Modal>
      )}

      {vencimentoAberto && (
        <Modal
          titulo={`Editar data de vencimento — ${vencimentoAberto.descricaoVenda}`}
          onFechar={() => setVencimentoAberto(null)}
        >
          <EditarVencimentoForm
            vendaId={vencimentoAberto.vendaId}
            numero={vencimentoAberto.numero}
            vencimentoAtual={vencimentoAberto.vencimentoAtual}
            aoSucesso={() => {
              setVencimentoAberto(null)
              carregar()
            }}
            aoCancelar={() => setVencimentoAberto(null)}
          />
        </Modal>
      )}

      {pagamentoAberto && (
        <Modal
          titulo={`Registrar pagamento — ${pagamentoAberto.descricaoVenda}`}
          onFechar={() => setPagamentoAberto(null)}
        >
          <RegistrarPagamentoForm
            vendaId={pagamentoAberto.vendaId}
            numero={pagamentoAberto.numero}
            saldoDevedor={pagamentoAberto.saldoDevedor}
            aoSucesso={() => {
              setPagamentoAberto(null)
              carregar()
            }}
            aoCancelar={() => setPagamentoAberto(null)}
          />
        </Modal>
      )}

      {historicoPagamentoAberto && (
        <Modal
          titulo={`Histórico de pagamentos — ${historicoPagamentoAberto.descricaoVenda}`}
          onFechar={() => setHistoricoPagamentoAberto(null)}
        >
          <div className="flex flex-col gap-3">
            {historicoPagamentoAberto.historico.map((h) => (
              <div key={h.id} className="rounded-lg border border-brand-border bg-brand-bg p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-brand-text">{formatoMoeda.format(Number(h.valorPago))} pago</span>
                  <span className="text-xs text-brand-muted">{formatoDataHora.format(new Date(h.criadoEm))}</span>
                </div>
                <p className="mt-1 text-xs text-brand-muted">
                  Saldo foi de {formatoMoeda.format(Number(h.saldoAnterior))} para{' '}
                  {formatoMoeda.format(Number(h.saldoNovo))}
                  {Number(h.percentualJuros) > 0 && ` (com ${Number(h.percentualJuros)}% de juros)`}
                </p>
                {h.observacoes && <p className="mt-2 text-sm text-brand-text">{h.observacoes}</p>}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </AppLayout>
  )
}

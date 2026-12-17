const { z } = require('zod');
const vendaService = require('../services/vendaService');
const { statusParcela } = require('../lib/parcelaUtil');

const registrarSchema = z.object({
  clienteId: z.uuid('Cliente inválido.'),
  produtoId: z.uuid('Produto inválido.').optional(),
  descricao: z.string().optional(),
  observacoes: z.string().optional(),
  valorTotal: z.number().positive('Valor total deve ser maior que zero.'),
  numParcelas: z.number().int().min(1, 'Número de parcelas deve ser ao menos 1.'),
  dataInicio: z.coerce.date('Data de início inválida.'),
  intervaloDias: z.number().int().positive().optional(),
  justificativaEstoque: z.string().optional(),
});

const registrarPagamentoSchema = z.object({
  valorPago: z.number().positive('Valor pago deve ser maior que zero.'),
  percentualJuros: z.number().min(0, 'Juros não pode ser negativo.').max(100, 'Juros acima de 100% não faz sentido aqui.').optional(),
  observacoes: z.string().max(500, 'Observação muito longa.').optional(),
});

const atualizarVencimentoSchema = z.object({
  vencimento: z.coerce.date('Data de vencimento inválida.'),
});

const atualizarVendaSchema = z.object({
  descricao: z.string().max(255, 'Descrição muito longa.').optional().nullable(),
  observacoes: z.string().optional().nullable(),
});

function comStatusDasParcelas(venda) {
  if (!venda.parcelas) return venda;
  return { ...venda, parcelas: venda.parcelas.map((p) => ({ ...p, status: statusParcela(p) })) };
}

async function registrar(req, res) {
  const dados = registrarSchema.parse(req.body);
  const venda = await vendaService.registrar(req.usuario.negocioId, {
    ...dados,
    usuarioId: req.usuario.id,
  });
  res.status(201).json({ venda: comStatusDasParcelas(venda) });
}

async function listar(req, res) {
  const vendas = await vendaService.listar(req.usuario.negocioId);
  res.status(200).json({ vendas: vendas.map(comStatusDasParcelas) });
}

async function detalhar(req, res) {
  const venda = await vendaService.buscarDetalhe(req.usuario.negocioId, req.params.id);
  res.status(200).json({ venda: comStatusDasParcelas(venda) });
}

async function registrarPagamento(req, res) {
  const numero = Number(req.params.numero);
  const dados = registrarPagamentoSchema.parse(req.body);
  const parcela = await vendaService.registrarPagamento(req.usuario.negocioId, req.params.id, numero, dados);
  res.status(200).json({ parcela: { ...parcela, status: statusParcela(parcela) } });
}

async function atualizarVencimento(req, res) {
  const numero = Number(req.params.numero);
  const { vencimento } = atualizarVencimentoSchema.parse(req.body);
  const parcela = await vendaService.atualizarVencimento(req.usuario.negocioId, req.params.id, numero, vencimento);
  res.status(200).json({ parcela: { ...parcela, status: statusParcela(parcela) } });
}

async function desfazerPagamento(req, res) {
  const numero = Number(req.params.numero);
  const parcela = await vendaService.desfazerPagamento(req.usuario.negocioId, req.params.id, numero);
  res.status(200).json({ parcela: { ...parcela, status: statusParcela(parcela) } });
}

async function atualizar(req, res) {
  const dados = atualizarVendaSchema.parse(req.body);
  const venda = await vendaService.atualizar(req.usuario.negocioId, req.params.id, dados);
  res.status(200).json({ venda });
}

module.exports = {
  registrar,
  listar,
  detalhar,
  registrarPagamento,
  desfazerPagamento,
  atualizarVencimento,
  atualizar,
};

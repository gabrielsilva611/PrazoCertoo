const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/lib/prisma');

const emailDono = `teste-vendas-${Date.now()}@exemplo.com`;
const senha = 'senhaDeTeste123';

let token;
let negocioId;
let clienteId;

function diasAtras(n) {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}

beforeAll(async () => {
  const registro = await request(app)
    .post('/auth/registro')
    .send({ nome: 'Dono de Teste', email: emailDono, senha });
  token = registro.body.token;
  negocioId = registro.body.usuario.id;

  const cliente = await request(app)
    .post('/clientes')
    .set('Authorization', `Bearer ${token}`)
    .send({ nome: 'Cliente da Venda', telefone: '(47) 97777-3333' });
  clienteId = cliente.body.cliente.id;
});

afterAll(async () => {
  await prisma.historicoPagamento.deleteMany({ where: { parcela: { venda: { negocioId } } } });
  await prisma.historicoEdicaoVenda.deleteMany({ where: { venda: { negocioId } } });
  await prisma.parcela.deleteMany({ where: { venda: { negocioId } } });
  await prisma.venda.deleteMany({ where: { negocioId } });
  await prisma.movimentacaoEstoque.deleteMany({ where: { produto: { negocioId } } });
  await prisma.produto.deleteMany({ where: { negocioId } });
  await prisma.cliente.deleteMany({ where: { negocioId } });
  await prisma.usuario.deleteMany({ where: { email: emailDono } });
  await prisma.$disconnect();
});

function autenticado(req) {
  return req.set('Authorization', `Bearer ${token}`);
}

describe('POST /vendas', () => {
  test('registra venda e calcula as parcelas automaticamente (RF08, RF09)', async () => {
    const resposta = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      descricao: 'Perfume 212 VIP Rosa',
      valorTotal: 680,
      numParcelas: 3,
      dataInicio: diasAtras(60),
    });

    expect(resposta.status).toBe(201);
    expect(resposta.body.venda.parcelas).toHaveLength(3);
    expect(resposta.body.venda.parcelas.map((p) => p.valor)).toEqual(['226.67', '226.67', '226.66']);
  });

  test('rejeita venda para cliente inexistente com 404 (RN05)', async () => {
    const resposta = await autenticado(request(app).post('/vendas')).send({
      clienteId: '00000000-0000-0000-0000-000000000000',
      valorTotal: 100,
      numParcelas: 1,
      dataInicio: diasAtras(0),
    });
    expect(resposta.status).toBe(404);
  });

  test('rejeita venda com produto inexistente com 404', async () => {
    const resposta = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      produtoId: '00000000-0000-0000-0000-000000000000',
      valorTotal: 100,
      numParcelas: 1,
      dataInicio: diasAtras(0),
    });
    expect(resposta.status).toBe(404);
  });

  test('venda com produto vinculado debita o estoque (RF26)', async () => {
    const produto = await autenticado(request(app).post('/produtos')).send({
      nome: 'Perfume da Venda',
      unidade: 'un',
      precoCusto: 20,
      precoVenda: 50,
      estoqueMinimo: 0,
    });
    const produtoId = produto.body.produto.id;
    await autenticado(request(app).post(`/produtos/${produtoId}/movimentacoes`)).send({
      tipo: 'ENTRADA',
      quantidade: 5,
    });

    const resposta = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      produtoId,
      descricao: 'Venda com produto',
      valorTotal: 50,
      numParcelas: 1,
      dataInicio: diasAtras(0),
    });

    expect(resposta.status).toBe(201);
    const produtoAtualizado = await autenticado(request(app).get(`/produtos/${produtoId}`));
    expect(produtoAtualizado.body.produto.saldoAtual).toBe(4);
  });

  test('venda com produto sem estoque exige justificativaEstoque, com 409 (RN10)', async () => {
    const produto = await autenticado(request(app).post('/produtos')).send({
      nome: 'Perfume Esgotado',
      unidade: 'un',
      precoCusto: 20,
      precoVenda: 50,
      estoqueMinimo: 0,
    });
    const produtoId = produto.body.produto.id;

    const semJustificativa = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      produtoId,
      valorTotal: 50,
      numParcelas: 1,
      dataInicio: diasAtras(0),
    });
    expect(semJustificativa.status).toBe(409);

    const comJustificativa = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      produtoId,
      valorTotal: 50,
      numParcelas: 1,
      dataInicio: diasAtras(0),
      justificativaEstoque: 'Cliente levou por encomenda',
    });
    expect(comJustificativa.status).toBe(201);

    const produtoAtualizado = await autenticado(request(app).get(`/produtos/${produtoId}`));
    expect(produtoAtualizado.body.produto.saldoAtual).toBe(-1);
  });

  test('rejeita dados inválidos (valor negativo) com 400', async () => {
    const resposta = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      valorTotal: -50,
      numParcelas: 1,
      dataInicio: diasAtras(0),
    });
    expect(resposta.status).toBe(400);
  });
});

describe('pagamento de parcelas e reflexo no score (RF11, RF12, RN02)', () => {
  // Cliente isolado, só pra esse bloco — evita contaminação com as parcelas
  // criadas no describe "POST /vendas" acima.
  let clienteIsoladoId;
  let vendaId;

  beforeAll(async () => {
    const cliente = await autenticado(request(app).post('/clientes')).send({
      nome: 'Cliente do Pagamento',
      telefone: '(47) 96666-4444',
    });
    clienteIsoladoId = cliente.body.cliente.id;

    // 3 parcelas diárias, todas recentes e vencidas — sem cair na regra dos
    // "mais de 30 dias", só na contagem simples de atrasos (RN02).
    const venda = await autenticado(request(app).post('/vendas')).send({
      clienteId: clienteIsoladoId,
      valorTotal: 300,
      numParcelas: 3,
      dataInicio: diasAtras(5),
      intervaloDias: 1,
    });
    vendaId = venda.body.venda.id;
  });

  test('parcela não paga com vencimento no passado aparece como ATRASADO', async () => {
    const resposta = await autenticado(request(app).get(`/vendas/${vendaId}`));
    expect(resposta.body.venda.parcelas[0].status).toBe('ATRASADO');
  });

  test('com as 3 parcelas atrasadas, o cliente já é INADIMPLENTE (RN02)', async () => {
    const resposta = await autenticado(request(app).get(`/clientes/${clienteIsoladoId}`));
    expect(resposta.body.cliente.score).toBe('INADIMPLENTE');
  });

  test('marca a parcela 1 como paga', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 100,
    });
    expect(resposta.status).toBe(200);
    expect(resposta.body.parcela.status).toBe('PAGO');
  });

  test('pagar a mesma parcela de novo retorna 409', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 100,
    });
    expect(resposta.status).toBe(409);
  });

  test('com 2 parcelas atrasadas restantes, o cliente vira IRREGULAR', async () => {
    const resposta = await autenticado(request(app).get(`/clientes/${clienteIsoladoId}`));
    expect(resposta.body.cliente.score).toBe('IRREGULAR');
  });
});

describe('pagamento parcial e juros (RF11)', () => {
  let clienteId;
  let vendaId;

  beforeEach(async () => {
    const cliente = await autenticado(request(app).post('/clientes')).send({
      nome: 'Cliente Pagamento Parcial',
      telefone: '(47) 95555-1111',
    });
    clienteId = cliente.body.cliente.id;

    const venda = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      valorTotal: 100,
      numParcelas: 1,
      dataInicio: diasAtras(1),
    });
    vendaId = venda.body.venda.id;
  });

  test('pagamento parcial abate o saldo devedor e mantém a parcela em aberto', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 40,
    });

    expect(resposta.status).toBe(200);
    expect(resposta.body.parcela.status).not.toBe('PAGO');
    expect(Number(resposta.body.parcela.saldoDevedor)).toBe(60);
  });

  test('dois pagamentos parciais que somam o valor total quitam a parcela', async () => {
    await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({ valorPago: 40 });
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 60,
    });

    expect(resposta.body.parcela.status).toBe('PAGO');
    expect(Number(resposta.body.parcela.saldoDevedor)).toBe(0);
  });

  test('juros soma sobre o saldo que sobra depois de abater o pagamento', async () => {
    // Devia 100, paga 40 -> sobra 60. +10% de juros sobre os 60 = 66.
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 40,
      percentualJuros: 10,
    });

    expect(resposta.body.parcela.status).not.toBe('PAGO');
    expect(Number(resposta.body.parcela.saldoDevedor)).toBe(66);
  });

  test('pagar mais do que o saldo com juros não deixa saldo negativo', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 200,
      percentualJuros: 10,
    });

    expect(resposta.body.parcela.status).toBe('PAGO');
    expect(Number(resposta.body.parcela.saldoDevedor)).toBe(0);
  });

  test('valorPago zero ou negativo é rejeitado (400)', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 0,
    });
    expect(resposta.status).toBe(400);
  });

  test('grava a observação do pagamento no histórico (RF11)', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 40,
      percentualJuros: 10,
      observacoes: 'Cliente pagou menos porque ficou sem dinheiro esse mês.',
    });
    expect(resposta.status).toBe(200);

    const parcela = await prisma.parcela.findFirst({ where: { vendaId, numero: 1 } });
    const historico = await prisma.historicoPagamento.findMany({ where: { parcelaId: parcela.id } });

    expect(historico).toHaveLength(1);
    expect(historico[0].observacoes).toBe('Cliente pagou menos porque ficou sem dinheiro esse mês.');
    expect(Number(historico[0].valorPago)).toBe(40);
    expect(Number(historico[0].percentualJuros)).toBe(10);
    expect(Number(historico[0].saldoAnterior)).toBe(100);
    expect(Number(historico[0].saldoNovo)).toBe(66);
  });

  test('observação é opcional', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({
      valorPago: 100,
    });
    expect(resposta.status).toBe(200);

    const parcela = await prisma.parcela.findFirst({ where: { vendaId, numero: 1 } });
    const historico = await prisma.historicoPagamento.findMany({ where: { parcelaId: parcela.id } });
    expect(historico[0].observacoes).toBeNull();
  });
});

describe('PATCH /vendas/:id/parcelas/:numero/desfazer-pagamento', () => {
  let clienteId;
  let vendaId;

  beforeEach(async () => {
    const cliente = await autenticado(request(app).post('/clientes')).send({
      nome: 'Cliente Desfazer Pagamento',
      telefone: '(47) 93333-1111',
    });
    clienteId = cliente.body.cliente.id;

    const venda = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      valorTotal: 100,
      numParcelas: 1,
      dataInicio: diasAtras(1),
    });
    vendaId = venda.body.venda.id;
  });

  test('desfaz um pagamento e restaura o saldo devedor original', async () => {
    await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/pagar`)).send({ valorPago: 100 });

    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/desfazer-pagamento`));

    expect(resposta.status).toBe(200);
    expect(resposta.body.parcela.status).not.toBe('PAGO');
    expect(Number(resposta.body.parcela.saldoDevedor)).toBe(100);
  });

  test('desfazer uma parcela que não está paga retorna 409', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/desfazer-pagamento`));
    expect(resposta.status).toBe(409);
  });

  test('parcela inexistente retorna 404', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/99/desfazer-pagamento`));
    expect(resposta.status).toBe(404);
  });
});

describe('PATCH /vendas/:id/parcelas/:numero/vencimento', () => {
  let clienteId;
  let vendaId;

  beforeEach(async () => {
    const cliente = await autenticado(request(app).post('/clientes')).send({
      nome: 'Cliente Correção de Data',
      telefone: '(47) 94444-2222',
    });
    clienteId = cliente.body.cliente.id;

    const venda = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      valorTotal: 100,
      numParcelas: 1,
      dataInicio: diasAtras(1),
    });
    vendaId = venda.body.venda.id;
  });

  test('corrige o vencimento de uma parcela', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/vencimento`)).send({
      vencimento: '2026-12-25',
    });

    expect(resposta.status).toBe(200);
    expect(resposta.body.parcela.vencimento).toContain('2026-12-25');
  });

  test('data de vencimento inválida é rejeitada (400)', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/1/vencimento`)).send({
      vencimento: 'nao-eh-uma-data',
    });
    expect(resposta.status).toBe(400);
  });

  test('parcela inexistente retorna 404', async () => {
    const resposta = await autenticado(request(app).patch(`/vendas/${vendaId}/parcelas/99/vencimento`)).send({
      vencimento: '2026-12-25',
    });
    expect(resposta.status).toBe(404);
  });
});

describe('PUT /vendas/:id', () => {
  let clienteId;
  let vendaId;

  beforeEach(async () => {
    const cliente = await autenticado(request(app).post('/clientes')).send({
      nome: 'Cliente Correção de Venda',
      telefone: '(47) 92222-4444',
    });
    clienteId = cliente.body.cliente.id;

    const venda = await autenticado(request(app).post('/vendas')).send({
      clienteId,
      descricao: 'iphone 15 pro',
      observacoes: 'cliente de confiança',
      valorTotal: 100,
      numParcelas: 1,
      dataInicio: diasAtras(1),
    });
    vendaId = venda.body.venda.id;
  });

  test('corrige descrição e observações de uma venda', async () => {
    const resposta = await autenticado(request(app).put(`/vendas/${vendaId}`)).send({
      descricao: 'iPhone 15 Pro Max',
      observacoes: 'corrigido: modelo errado no cadastro original',
    });

    expect(resposta.status).toBe(200);
    expect(resposta.body.venda.descricao).toBe('iPhone 15 Pro Max');
    expect(resposta.body.venda.observacoes).toBe('corrigido: modelo errado no cadastro original');
  });

  test('grava o histórico de edição com os valores antigos e novos', async () => {
    await autenticado(request(app).put(`/vendas/${vendaId}`)).send({
      descricao: 'iPhone 15 Pro Max',
      observacoes: 'corrigido',
    });

    const historico = await prisma.historicoEdicaoVenda.findMany({ where: { vendaId } });
    expect(historico).toHaveLength(1);
    expect(historico[0].descricaoAnterior).toBe('iphone 15 pro');
    expect(historico[0].descricaoNova).toBe('iPhone 15 Pro Max');
    expect(historico[0].observacoesAnterior).toBe('cliente de confiança');
    expect(historico[0].observacoesNova).toBe('corrigido');
  });

  test('venda inexistente retorna 404', async () => {
    const resposta = await autenticado(request(app).put('/vendas/00000000-0000-0000-0000-000000000000')).send({
      descricao: 'qualquer coisa',
    });
    expect(resposta.status).toBe(404);
  });
});

describe('GET /vendas', () => {
  test('lista as vendas do negócio', async () => {
    const resposta = await autenticado(request(app).get('/vendas'));
    expect(resposta.status).toBe(200);
    expect(resposta.body.vendas.length).toBeGreaterThan(0);
    expect(resposta.body.vendas[0].cliente).toBeDefined();
  });
});

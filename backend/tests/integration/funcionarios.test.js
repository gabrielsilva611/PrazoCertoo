const request = require('supertest');
const app = require('../../src/app');
const prisma = require('../../src/lib/prisma');
const { criarTokenFuncionario } = require('../helpers/autenticacao');

const emailDono = `teste-funcionarios-${Date.now()}@exemplo.com`;
const senhaDono = 'senhaDeTeste123';

let tokenDono;
let negocioId;

function autenticado(req, token) {
  return req.set('Authorization', `Bearer ${token ?? tokenDono}`);
}

beforeAll(async () => {
  const registro = await request(app)
    .post('/auth/registro')
    .send({ nome: 'Dono de Teste', email: emailDono, senha: senhaDono });
  tokenDono = registro.body.token;
  negocioId = registro.body.usuario.id;
});

afterAll(async () => {
  await prisma.usuario.deleteMany({ where: { negocioId } });
  await prisma.$disconnect();
});

describe('POST /funcionarios', () => {
  test('Dono cria um funcionário, que nasce sem nenhuma permissão por padrão', async () => {
    const resposta = await autenticado(request(app).post('/funcionarios')).send({
      nome: 'Funcionário Um',
      email: `funcionario-um-${Date.now()}@exemplo.com`,
      senha: 'senhaDoFuncionario123',
    });

    expect(resposta.status).toBe(201);
    expect(resposta.body.funcionario).toMatchObject({
      nome: 'Funcionário Um',
      perfil: 'FUNCIONARIO',
      ativo: true,
      podeVerRelatorios: false,
      podeGerenciarEstoque: false,
      podeGerenciarConfiguracoes: false,
      podeExcluirCadastros: false,
    });
    expect(resposta.body.funcionario.senhaHash).toBeUndefined();
  });

  test('funcionário consegue logar e usar a área liberada na criação', async () => {
    const email = `funcionario-dois-${Date.now()}@exemplo.com`;
    await autenticado(request(app).post('/funcionarios')).send({
      nome: 'Funcionário Dois',
      email,
      senha: 'senhaDoFuncionario123',
      podeVerRelatorios: true,
    });

    const login = await request(app).post('/auth/login').send({ email, senha: 'senhaDoFuncionario123' });
    expect(login.status).toBe(200);
    expect(login.body.usuario.podeVerRelatorios).toBe(true);

    const dashboard = await autenticado(request(app).get('/dashboard'), login.body.token);
    expect(dashboard.status).toBe(200);
  });

  test('rejeita e-mail duplicado com 409', async () => {
    const resposta = await autenticado(request(app).post('/funcionarios')).send({
      nome: 'Duplicado',
      email: emailDono,
      senha: 'senhaDoFuncionario123',
    });
    expect(resposta.status).toBe(409);
  });

  test('funcionário não pode gerenciar outros funcionários (403)', async () => {
    const tokenFuncionario = await criarTokenFuncionario(negocioId);
    const resposta = await autenticado(
      request(app).post('/funcionarios'),
      tokenFuncionario,
    ).send({ nome: 'Intruso', email: `intruso-${Date.now()}@exemplo.com`, senha: 'senhaQualquer123' });

    expect(resposta.status).toBe(403);
  });
});

describe('GET /funcionarios', () => {
  test('lista só os funcionários do negócio, nunca o próprio Dono', async () => {
    const resposta = await autenticado(request(app).get('/funcionarios'));

    expect(resposta.status).toBe(200);
    expect(resposta.body.funcionarios.length).toBeGreaterThan(0);
    expect(resposta.body.funcionarios.every((f) => f.perfil === 'FUNCIONARIO')).toBe(true);
  });
});

describe('PATCH /funcionarios/:id', () => {
  test('Dono libera uma permissão que o funcionário não tinha', async () => {
    const criado = await autenticado(request(app).post('/funcionarios')).send({
      nome: 'Funcionário Três',
      email: `funcionario-tres-${Date.now()}@exemplo.com`,
      senha: 'senhaDoFuncionario123',
    });
    const id = criado.body.funcionario.id;

    const resposta = await autenticado(request(app).patch(`/funcionarios/${id}`)).send({
      podeGerenciarEstoque: true,
    });

    expect(resposta.status).toBe(200);
    expect(resposta.body.funcionario.podeGerenciarEstoque).toBe(true);
  });

  test('Dono desativa um funcionário, que passa a ser barrado no login', async () => {
    const email = `funcionario-quatro-${Date.now()}@exemplo.com`;
    const criado = await autenticado(request(app).post('/funcionarios')).send({
      nome: 'Funcionário Quatro',
      email,
      senha: 'senhaDoFuncionario123',
    });

    await autenticado(request(app).patch(`/funcionarios/${criado.body.funcionario.id}`)).send({ ativo: false });

    const login = await request(app).post('/auth/login').send({ email, senha: 'senhaDoFuncionario123' });
    expect(login.status).toBe(403);
  });
});

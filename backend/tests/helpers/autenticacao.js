const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('../../src/lib/prisma');

// RN03/RN13: helper pra testar rotas restritas por permissão — cria um
// Funcionário de teste direto no banco (mais rápido que passar pelo endpoint
// de cadastro) e assina o token dele. Sem overrides, nasce sem nenhuma
// permissão liberada (igual o padrão de POST /funcionarios).
async function criarTokenFuncionario(negocioId, permissoes = {}) {
  const id = crypto.randomUUID();
  const flags = {
    podeVerRelatorios: permissoes.podeVerRelatorios ?? false,
    podeGerenciarEstoque: permissoes.podeGerenciarEstoque ?? false,
    podeGerenciarConfiguracoes: permissoes.podeGerenciarConfiguracoes ?? false,
    podeExcluirCadastros: permissoes.podeExcluirCadastros ?? false,
  };

  await prisma.usuario.create({
    data: {
      id,
      negocioId,
      nome: 'Funcionário de Teste',
      email: `teste-funcionario-${Date.now()}@exemplo.com`,
      senhaHash: 'hash-fake-nao-usado-no-login',
      perfil: 'FUNCIONARIO',
      ...flags,
    },
  });
  return jwt.sign({ sub: id, negocioId, perfil: 'FUNCIONARIO', ...flags }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
}

module.exports = { criarTokenFuncionario };

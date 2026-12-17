const prisma = require('../lib/prisma');

function buscarPorEmail(email) {
  return prisma.usuario.findUnique({ where: { email } });
}

function buscarPorId(id) {
  return prisma.usuario.findUnique({ where: { id } });
}

function criar(dados) {
  return prisma.usuario.create({ data: dados });
}

function atualizarCorDestaque(id, corDestaque) {
  return prisma.usuario.update({ where: { id }, data: { corDestaque } });
}

// Equipe de um negócio = funcionários cujo negocioId aponta pro Dono (negocioId).
// O próprio Dono não entra na lista — essa tela só gerencia quem ele contratou.
function listarEquipe(negocioId) {
  return prisma.usuario.findMany({
    where: { negocioId, perfil: 'FUNCIONARIO' },
    orderBy: { nome: 'asc' },
    omit: { senhaHash: true },
  });
}

function buscarFuncionarioPorId(negocioId, id) {
  return prisma.usuario.findFirst({
    where: { id, negocioId, perfil: 'FUNCIONARIO' },
    omit: { senhaHash: true },
  });
}

function atualizarFuncionario(negocioId, id, dados) {
  return prisma.usuario.updateMany({ where: { id, negocioId, perfil: 'FUNCIONARIO' }, data: dados });
}

module.exports = {
  buscarPorEmail,
  buscarPorId,
  criar,
  atualizarCorDestaque,
  listarEquipe,
  buscarFuncionarioPorId,
  atualizarFuncionario,
};

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const usuarioRepository = require('../repositories/usuarioRepository');
const AppError = require('../lib/AppError');

const CUSTO_HASH = 12; // mesmo custo usado pro Dono em authService

// Dono cria um funcionário sob o próprio negócio (negocioId = id do Dono,
// igual registrarDono faz pra si mesmo). Permissões começam todas desligadas
// por padrão — o Dono libera uma a uma depois, se quiser.
async function criar(negocioId, { nome, email, senha, ...permissoes }) {
  const existente = await usuarioRepository.buscarPorEmail(email);
  if (existente) {
    throw new AppError('E-mail já cadastrado.', 409);
  }

  const senhaHash = await bcrypt.hash(senha, CUSTO_HASH);

  return usuarioRepository.criar({
    id: crypto.randomUUID(),
    negocioId,
    nome,
    email,
    senhaHash,
    perfil: 'FUNCIONARIO',
    podeVerRelatorios: permissoes.podeVerRelatorios ?? false,
    podeGerenciarEstoque: permissoes.podeGerenciarEstoque ?? false,
    podeGerenciarConfiguracoes: permissoes.podeGerenciarConfiguracoes ?? false,
    podeExcluirCadastros: permissoes.podeExcluirCadastros ?? false,
  });
}

function listar(negocioId) {
  return usuarioRepository.listarEquipe(negocioId);
}

async function atualizar(negocioId, id, dados) {
  const funcionario = await usuarioRepository.buscarFuncionarioPorId(negocioId, id);
  if (!funcionario) {
    throw new AppError('Funcionário não encontrado.', 404);
  }

  await usuarioRepository.atualizarFuncionario(negocioId, id, dados);
  return usuarioRepository.buscarFuncionarioPorId(negocioId, id);
}

module.exports = { criar, listar, atualizar };

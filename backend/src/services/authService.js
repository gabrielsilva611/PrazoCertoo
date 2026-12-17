const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const usuarioRepository = require('../repositories/usuarioRepository');
const AppError = require('../lib/AppError');

const CUSTO_HASH = 12; // RNF06, Seção 6.1 do RFC
const EXPIRACAO_TOKEN = '8h'; // Seção 6.1 do RFC

// Cria o primeiro usuário de um negócio. O Dono é o próprio "negócio":
// negocioId aponta pro seu próprio id (RN08, RN15 — isolamento multi-tenant).
async function registrarDono({ nome, email, senha }) {
  const existente = await usuarioRepository.buscarPorEmail(email);
  if (existente) {
    throw new AppError('E-mail já cadastrado.', 409);
  }

  const id = crypto.randomUUID();
  const senhaHash = await bcrypt.hash(senha, CUSTO_HASH);

  const usuario = await usuarioRepository.criar({
    id,
    negocioId: id,
    nome,
    email,
    senhaHash,
    perfil: 'DONO',
  });

  return montarRespostaLogin(usuario);
}

// RF01, FA01: credenciais inválidas retornam a mesma mensagem genérica,
// sem revelar se o e-mail existe ou não.
async function login({ email, senha }) {
  const usuario = await usuarioRepository.buscarPorEmail(email);
  const senhaConfere = usuario && (await bcrypt.compare(senha, usuario.senhaHash));

  if (!senhaConfere) {
    throw new AppError('E-mail ou senha incorretos.', 401);
  }

  if (!usuario.ativo) {
    throw new AppError('Conta desativada. Fale com o Dono do negócio.', 403);
  }

  return montarRespostaLogin(usuario);
}

// Permissões viajam no token: se o Dono mudar depois, só valem no próximo
// login do funcionário (mesmo comportamento que já vale pro campo `perfil`).
function montarRespostaLogin(usuario) {
  const permissoes = {
    podeVerRelatorios: usuario.podeVerRelatorios,
    podeGerenciarEstoque: usuario.podeGerenciarEstoque,
    podeGerenciarConfiguracoes: usuario.podeGerenciarConfiguracoes,
    podeExcluirCadastros: usuario.podeExcluirCadastros,
  };

  const token = jwt.sign(
    { sub: usuario.id, negocioId: usuario.negocioId, perfil: usuario.perfil, ...permissoes },
    process.env.JWT_SECRET,
    { expiresIn: EXPIRACAO_TOKEN },
  );

  return {
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      corDestaque: usuario.corDestaque,
      ...permissoes,
    },
  };
}

module.exports = { registrarDono, login };

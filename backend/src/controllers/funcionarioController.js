const { z } = require('zod');
const funcionarioService = require('../services/funcionarioService');

const permissoesSchema = {
  podeVerRelatorios: z.boolean().optional(),
  podeGerenciarEstoque: z.boolean().optional(),
  podeGerenciarConfiguracoes: z.boolean().optional(),
  podeExcluirCadastros: z.boolean().optional(),
};

const criarSchema = z.object({
  nome: z.string().min(2, 'Nome muito curto.'),
  email: z.email('E-mail inválido.'),
  senha: z.string().min(8, 'Senha deve ter ao menos 8 caracteres.'),
  ...permissoesSchema,
});

const atualizarSchema = z.object({
  ativo: z.boolean().optional(),
  ...permissoesSchema,
});

async function listar(req, res) {
  const funcionarios = await funcionarioService.listar(req.usuario.negocioId);
  res.status(200).json({ funcionarios });
}

async function criar(req, res) {
  const dados = criarSchema.parse(req.body);
  const funcionario = await funcionarioService.criar(req.usuario.negocioId, dados);
  res.status(201).json({
    funcionario: {
      id: funcionario.id,
      nome: funcionario.nome,
      email: funcionario.email,
      perfil: funcionario.perfil,
      ativo: funcionario.ativo,
      podeVerRelatorios: funcionario.podeVerRelatorios,
      podeGerenciarEstoque: funcionario.podeGerenciarEstoque,
      podeGerenciarConfiguracoes: funcionario.podeGerenciarConfiguracoes,
      podeExcluirCadastros: funcionario.podeExcluirCadastros,
    },
  });
}

async function atualizar(req, res) {
  const dados = atualizarSchema.parse(req.body);
  const funcionario = await funcionarioService.atualizar(req.usuario.negocioId, req.params.id, dados);
  res.status(200).json({ funcionario });
}

module.exports = { listar, criar, atualizar };

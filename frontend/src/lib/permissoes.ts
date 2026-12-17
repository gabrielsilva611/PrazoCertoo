import type { PermissoesFuncionario, Usuario } from '../types'

// Dono sempre passa; Funcionário só se a flag específica estiver ligada.
// Usuario sempre traz as 4 flags (default false no banco), então isso também
// funciona pra conta Dono, cujas flags nunca são consultadas de verdade.
export function temPermissao(
  usuario: Pick<Usuario, 'perfil'> & Partial<PermissoesFuncionario>,
  chave: keyof PermissoesFuncionario,
): boolean {
  return usuario.perfil === 'DONO' || usuario[chave] === true
}

// Metadados das 4 áreas delegáveis — usado tanto no form de criação quanto na
// tabela de edição, pra não duplicar os rótulos/descrições nos dois lugares.
export const PERMISSOES_FUNCIONARIO: Array<{
  chave: keyof PermissoesFuncionario
  rotulo: string
  descricao: string
}> = [
  {
    chave: 'podeVerRelatorios',
    rotulo: 'Dashboard e Relatórios',
    descricao: 'Ver indicadores gerenciais e relatórios do negócio.',
  },
  {
    chave: 'podeGerenciarEstoque',
    rotulo: 'Inventário',
    descricao: 'Abrir e conferir contagens de estoque físico.',
  },
  {
    chave: 'podeGerenciarConfiguracoes',
    rotulo: 'Configurações',
    descricao: 'Alterar configurações do negócio (ex: cor de destaque).',
  },
  {
    chave: 'podeExcluirCadastros',
    rotulo: 'Excluir cadastros',
    descricao: 'Desativar ou excluir clientes, produtos, categorias e fornecedores.',
  },
]

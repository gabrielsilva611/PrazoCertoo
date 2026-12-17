-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "ativo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pode_excluir_cadastros" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pode_gerenciar_configuracoes" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pode_gerenciar_estoque" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pode_ver_relatorios" BOOLEAN NOT NULL DEFAULT false;

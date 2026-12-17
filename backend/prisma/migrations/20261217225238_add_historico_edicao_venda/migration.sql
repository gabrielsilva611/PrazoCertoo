-- CreateTable
CREATE TABLE "historico_edicoes_venda" (
    "id" UUID NOT NULL,
    "venda_id" UUID NOT NULL,
    "descricao_anterior" VARCHAR(255),
    "descricao_nova" VARCHAR(255),
    "observacoes_anterior" TEXT,
    "observacoes_nova" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_edicoes_venda_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "historico_edicoes_venda_venda_id_idx" ON "historico_edicoes_venda"("venda_id");

-- AddForeignKey
ALTER TABLE "historico_edicoes_venda" ADD CONSTRAINT "historico_edicoes_venda_venda_id_fkey" FOREIGN KEY ("venda_id") REFERENCES "vendas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

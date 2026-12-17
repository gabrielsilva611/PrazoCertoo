-- CreateTable
CREATE TABLE "historico_pagamentos" (
    "id" UUID NOT NULL,
    "parcela_id" UUID NOT NULL,
    "valor_pago" DECIMAL(10,2) NOT NULL,
    "percentual_juros" DECIMAL(5,2),
    "saldo_anterior" DECIMAL(10,2) NOT NULL,
    "saldo_novo" DECIMAL(10,2) NOT NULL,
    "observacoes" TEXT,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "historico_pagamentos_parcela_id_idx" ON "historico_pagamentos"("parcela_id");

-- AddForeignKey
ALTER TABLE "historico_pagamentos" ADD CONSTRAINT "historico_pagamentos_parcela_id_fkey" FOREIGN KEY ("parcela_id") REFERENCES "parcelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

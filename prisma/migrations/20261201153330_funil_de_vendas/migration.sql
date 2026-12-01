-- CreateTable
CREATE TABLE "oportunidades" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "titulo" TEXT NOT NULL,
    "etapa" TEXT NOT NULL DEFAULT 'lead',
    "valor" INTEGER NOT NULL DEFAULT 0,
    "valorMensal" INTEGER NOT NULL DEFAULT 0,
    "origem" TEXT,
    "previsaoFechamento" DATETIME,
    "observacoes" TEXT,
    "motivoPerda" TEXT,
    "etapaDesde" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechadaEm" DATETIME,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    "clienteId" TEXT NOT NULL,
    CONSTRAINT "oportunidades_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "clientes" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "oportunidades_etapa_idx" ON "oportunidades"("etapa");

-- CreateIndex
CREATE INDEX "oportunidades_clienteId_idx" ON "oportunidades"("clienteId");

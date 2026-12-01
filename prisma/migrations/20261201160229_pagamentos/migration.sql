-- CreateTable
CREATE TABLE "pagamentos" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "competencia" DATETIME NOT NULL,
    "valor" INTEGER NOT NULL,
    "pagoEm" DATETIME NOT NULL,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mensalidadeId" TEXT NOT NULL,
    CONSTRAINT "pagamentos_mensalidadeId_fkey" FOREIGN KEY ("mensalidadeId") REFERENCES "mensalidades" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "pagamentos_mensalidadeId_competencia_key" ON "pagamentos"("mensalidadeId", "competencia");

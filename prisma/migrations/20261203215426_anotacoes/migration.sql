-- CreateTable
CREATE TABLE "anotacoes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "texto" TEXT NOT NULL,
    "tipo" TEXT NOT NULL DEFAULT 'lembrete',
    "concluida" BOOLEAN NOT NULL DEFAULT false,
    "concluidaEm" DATETIME,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    "projetoId" TEXT,
    CONSTRAINT "anotacoes_projetoId_fkey" FOREIGN KEY ("projetoId") REFERENCES "projetos" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "anotacoes_concluida_criadoEm_idx" ON "anotacoes"("concluida", "criadoEm");

-- CreateIndex
CREATE INDEX "anotacoes_projetoId_idx" ON "anotacoes"("projetoId");

-- CreateTable
CREATE TABLE "tentativas_login" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "chave" TEXT NOT NULL,
    "criadaEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "tentativas_login_chave_criadaEm_idx" ON "tentativas_login"("chave", "criadaEm");

/**
 * npm run backup — salva uma cópia do banco em backups/ (ou em BACKUP_DIR).
 * Um nome opcional marca o motivo no arquivo: npm run backup -- diario
 */
import { fazerBackup } from "./fazer-backup";

fazerBackup(process.argv[2]?.replace(/[^a-z0-9-]/gi, "") || "manual")
  .then((arquivo) => console.log(`✔ Backup salvo em ${arquivo}`))
  .catch((erro) => {
    console.error("✖ Backup falhou:", erro instanceof Error ? erro.message : erro);
    process.exit(1);
  });

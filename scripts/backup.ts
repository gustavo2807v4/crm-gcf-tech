/** npm run backup — salva uma cópia do banco em backups/ (ou em BACKUP_DIR). */
import { fazerBackup } from "./fazer-backup";

fazerBackup()
  .then((arquivo) => console.log(`✔ Backup salvo em ${arquivo}`))
  .catch((erro) => {
    console.error("✖ Backup falhou:", erro instanceof Error ? erro.message : erro);
    process.exit(1);
  });

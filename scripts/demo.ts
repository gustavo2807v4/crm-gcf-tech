/**
 * npm run demo — painel com dados FICTÍCIOS, para prints e apresentações.
 *
 * 1. Aponta para prisma/demo.db (seu banco real, prisma/dev.db, não é tocado)
 * 2. Cria as tabelas e recria os dados de demonstração (datas relativas a hoje)
 * 3. Sobe o painel em http://localhost:3001 com o selo "DEMO" na sidebar
 *
 * Flag --sem-servidor: só recria o banco demo, sem subir o painel.
 */
import { spawn, spawnSync } from "node:child_process";

const PORTA = 3001;
// No demo o controle de pagamentos começa 3 meses atrás, para haver histórico e atrasos.
const tresMesesAtras = new Date();
tresMesesAtras.setMonth(tresMesesAtras.getMonth() - 3);
const env = {
  ...process.env,
  DATABASE_URL: "file:./prisma/demo.db",
  PAINEL_DEMO: "1",
  PAGAMENTOS_DESDE: `${tresMesesAtras.getFullYear()}-${String(tresMesesAtras.getMonth() + 1).padStart(2, "0")}`,
};

function rodar(comando: string) {
  // shell: true para o Windows achar o "npx" (que é um .cmd).
  const resultado = spawnSync(comando, { stdio: "inherit", shell: true, env });
  if (resultado.status !== 0) process.exit(resultado.status ?? 1);
}

console.log("→ Preparando o banco de demonstração (prisma/demo.db)…");
rodar("npx prisma migrate deploy");
rodar("npx tsx prisma/seed.ts");

if (process.argv.includes("--sem-servidor")) process.exit(0);

console.log(`\n→ Subindo o painel DEMO em http://localhost:${PORTA}\n`);
const servidor = spawn(`npx next dev --port ${PORTA}`, { stdio: "inherit", shell: true, env });
servidor.on("exit", (codigo) => process.exit(codigo ?? 0));

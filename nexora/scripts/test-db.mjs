#!/usr/bin/env node
// Executa todos os testes SQL de supabase/tests/*.sql via psql.
// Cada arquivo roda em transação e faz ROLLBACK ao final (não altera dados).
// Uso: npm run test:db   (DB_URL opcional; padrão = Supabase local)
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const DB_URL = process.env.DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const dir = join(process.cwd(), "supabase", "tests");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

if (!files.length) {
  console.error("Nenhum teste SQL encontrado em supabase/tests");
  process.exit(1);
}

let failed = 0;
for (const f of files) {
  console.log(`\n▶ ${f}`);
  const r = spawnSync("psql", [DB_URL, "-q", "-v", "ON_ERROR_STOP=1", "-f", join(dir, f)], { stdio: "inherit" });
  if (r.error) {
    console.error(`Falha ao executar psql: ${r.error.message}`);
    process.exit(1);
  }
  if (r.status !== 0) {
    failed++;
    console.error(`✖ ${f} falhou (exit ${r.status})`);
  } else {
    console.log(`✔ ${f}`);
  }
}

console.log(`\n${files.length - failed}/${files.length} arquivos de teste aprovados`);
process.exit(failed ? 1 : 0);

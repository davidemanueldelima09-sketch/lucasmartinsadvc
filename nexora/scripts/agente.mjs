#!/usr/bin/env node
/**
 * Log dos agentes da NEXORA — registra no banco de produção o que cada agente fez.
 *
 *   node nexora/scripts/agente.mjs inicio <id> "<o que vai fazer>"
 *   node nexora/scripts/agente.mjs fim    <id> "<o que fez>"            (lê os commits do turno sozinho)
 *   node nexora/scripts/agente.mjs evento <id> <tipo> "<texto>" ['<json>']
 *        tipos: adicionou | editou | excluiu | banco | publicou | erro | nota
 *
 * Ids: ceo, mkt, eng, qa, cs, sales, fin, seo, ux, legal.
 * No "fim", cada commit feito desde o "inicio" vira um evento com os arquivos
 * adicionados, editados, excluídos e renomeados.
 *
 * Banco: API de gestão do Supabase (a credencial é injetada pelo proxy do ambiente).
 * Para testes locais: AGENTE_PSQL=postgresql://... usa o psql no lugar da API.
 * --dry imprime o SQL sem executar.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PROJECT = "fivkekfnztaaexhvorgj";
const AGENTS = ["ceo", "mkt", "eng", "qa", "cs", "sales", "fin", "seo", "ux", "legal"];
const TYPES = ["adicionou", "editou", "excluiu", "banco", "publicou", "erro", "nota"];

const args = process.argv.slice(2).filter((a) => a !== "--dry");
const dry = process.argv.includes("--dry");
const [cmd, agent, ...rest] = args;

function fail(msg) {
  console.error(`agente: ${msg}`);
  process.exit(1);
}
if (!["inicio", "fim", "evento"].includes(cmd)) fail("uso: inicio|fim|evento <id> ...");
if (!AGENTS.includes(agent)) fail(`id inválido "${agent}". Use: ${AGENTS.join(", ")}`);

/** Literal SQL seguro (aspas simples dobradas, sem bytes nulos). */
const lit = (v) => (v == null ? "null" : `'${String(v).replace(/\0/g, "").replace(/'/g, "''")}'`);
const json = (v) => (v == null ? "null" : `${lit(JSON.stringify(v))}::jsonb`);

function git(...a) {
  try {
    return execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function runSql(sql) {
  if (dry) {
    console.log(sql);
    return;
  }
  if (process.env.AGENTE_PSQL) {
    execFileSync("psql", [process.env.AGENTE_PSQL, "-v", "ON_ERROR_STOP=1", "-q", "-c", sql], { stdio: ["ignore", "ignore", "inherit"] });
    return;
  }
  const out = execFileSync(
    "curl",
    ["-sS", "--fail-with-body", "-X", "POST", `https://api.supabase.com/v1/projects/${PROJECT}/database/query`,
      "-H", "Content-Type: application/json", "-H", "Authorization: Bearer proxy", "--data-binary", "@-"],
    { input: JSON.stringify({ query: sql }), encoding: "utf8" },
  );
  if (/"message"\s*:/.test(out) && !out.trim().startsWith("[")) fail(`o banco recusou: ${out.slice(0, 300)}`);
}

/** Commits entre `from` e HEAD com os arquivos por tipo de mudança. */
function commitsSince(from) {
  const range = from ? `${from}..HEAD` : "HEAD~1..HEAD";
  const raw = git("log", "--reverse", "--name-status", "-M", "--format=%x1e%H%x1f%s%x1f%cI", range);
  return raw
    .split("\x1e")
    .filter((b) => b.trim())
    .map((block) => {
      const [head, ...lines] = block.split("\n");
      const [hash, mensagem, data] = head.split("\x1f");
      const c = { hash, mensagem, data, adicionados: [], editados: [], excluidos: [], renomeados: [] };
      for (const line of lines) {
        const [st, a, b] = line.split("\t");
        if (!st) continue;
        if (st.startsWith("A")) c.adicionados.push(a);
        else if (st.startsWith("D")) c.excluidos.push(a);
        else if (st.startsWith("R")) c.renomeados.push(`${a} → ${b}`);
        else c.editados.push(a);
      }
      return c;
    });
}

const stateFile = () => {
  const dir = git("rev-parse", "--git-dir");
  return dir ? join(dir, `nexora-agente-${agent}`) : null;
};

if (cmd === "inicio") {
  const tarefa = rest.join(" ").trim() || "Começou o turno";
  const head = git("rev-parse", "HEAD");
  const f = stateFile();
  if (f && head && !dry) writeFileSync(f, head);
  runSql(`select public.agent_inicio(${lit(agent)}, ${lit(tarefa)}, ${lit(head || null)});`);
  console.log(`agente ${agent}: início registrado${head ? ` (commit ${head.slice(0, 7)})` : ""}`);
}

if (cmd === "fim") {
  const resumo = rest.join(" ").trim() || "Foi descansar";
  const f = stateFile();
  const from = f && existsSync(f) ? readFileSync(f, "utf8").trim() : "";
  const commits = from ? commitsSince(from) : [];
  const stmts = commits.map((c) => {
    const total = c.adicionados.length + c.editados.length + c.excluidos.length + c.renomeados.length;
    return `insert into public.agent_log (agent_id, tipo, texto, ref, detalhes) values (${lit(agent)}, 'commit', ${lit(c.mensagem.slice(0, 600))}, ${lit(c.hash.slice(0, 40))}, ${json({ ...c, total })});`;
  });
  const soma = (k) => commits.reduce((n, c) => n + c[k].length, 0);
  const detalhes = { commits: commits.length, adicionados: soma("adicionados"), editados: soma("editados"), excluidos: soma("excluidos"), renomeados: soma("renomeados") };
  stmts.push(`select public.agent_fim(${lit(agent)}, ${lit(resumo)}, ${json(detalhes)});`);
  runSql(stmts.join("\n"));
  console.log(`agente ${agent}: fim registrado (${commits.length} commit(s), +${detalhes.adicionados} ~${detalhes.editados} -${detalhes.excluidos})`);
}

if (cmd === "evento") {
  const [tipo, texto, extra] = rest;
  if (!TYPES.includes(tipo)) fail(`tipo inválido "${tipo}". Use: ${TYPES.join(", ")}`);
  if (!texto) fail("informe o texto do evento");
  let detalhes = null;
  if (extra) {
    try { detalhes = JSON.parse(extra); } catch { fail("detalhes precisam ser JSON válido"); }
  }
  runSql(`insert into public.agent_log (agent_id, tipo, texto, detalhes) values (${lit(agent)}, ${lit(tipo)}, ${lit(texto.slice(0, 600))}, ${json(detalhes)});`);
  console.log(`agente ${agent}: evento "${tipo}" registrado`);
}

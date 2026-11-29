import { readFileSync } from "node:fs";
import path from "node:path";

/** Carrega .env.local (dev) e limpa os contadores de rate limit locais antes da suíte. */
export default async function globalSetup() {
  try {
    const raw = readFileSync(path.resolve(__dirname, "../../.env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch {
    // CI injeta as variáveis diretamente
  }
  const { admin } = await import("./helpers");
  await admin().from("rate_limits").delete().neq("key", "");
}

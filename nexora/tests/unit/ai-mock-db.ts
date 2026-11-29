// Mock encadeável do cliente Supabase que registra cada chamada.
export type Call = { table?: string; rpc?: string; args?: Record<string, unknown>; ops: [string, unknown[]][] };

export function mockDb(data: Record<string, unknown[]> = {}) {
  const calls: Call[] = [];
  const builder = (call: Call, result: unknown[]) => {
    const handler: ProxyHandler<object> = {
      get(_t, prop: string) {
        if (prop === "then") return (resolve: (v: unknown) => void) => resolve({ data: result, error: null, count: result.length });
        return (...args: unknown[]) => { call.ops.push([prop, args]); return proxy; };
      },
    };
    const proxy: object = new Proxy({}, handler);
    return proxy;
  };
  const db = {
    from(table: string) { const c: Call = { table, ops: [] }; calls.push(c); return builder(c, data[table] ?? []); },
    rpc(fn: string, args: Record<string, unknown>) { const c: Call = { rpc: fn, args, ops: [] }; calls.push(c); return builder(c, data[`rpc:${fn}`] ?? []); },
  };
  return { db, calls };
}

export function filteredByOrg(c: Call, org: string) {
  if (c.rpc) return c.args?.p_org === org;
  return c.ops.some(([op, a]) => op === "eq" && a[0] === "organization_id" && a[1] === org);
}

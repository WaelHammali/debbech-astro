/**
 * Three sources, because each platform supplies values differently:
 *  - `runtimeEnv` — Cloudflare Workers bindings (`locals.runtime.env`), the only source available
 *    to a request handler on Workers.
 *  - `import.meta.env` — local `.env`, which Vite inlines at build time.
 *  - `process.env` — the CI environment during a build (Cloudflare/Netlify both set it there),
 *    which Vite does not inline for non-PUBLIC_ keys.
 */
type RuntimeEnv = Record<string, string | undefined> | undefined;

export function env(name: string, runtimeEnv?: RuntimeEnv): string | undefined {
  return (
    runtimeEnv?.[name] ??
    (import.meta.env as Record<string, string | undefined>)[name] ??
    (typeof process !== "undefined" ? process.env?.[name] : undefined)
  );
}

export function requireEnv(name: string, runtimeEnv?: RuntimeEnv): string {
  const value = env(name, runtimeEnv);
  if (!value) throw new Error(`${name} not set`);
  return value;
}

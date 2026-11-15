/**
 * Locally the values come from `.env` (which Vite loads into import.meta.env); on Netlify there
 * is no .env file and the build only sees them as process.env, which Vite does not inline for
 * non-PUBLIC_ keys. Reading both is what makes the same code work in both places.
 */
export function env(name: string): string | undefined {
  return (import.meta.env as Record<string, string | undefined>)[name] ?? process.env[name];
}

export function requireEnv(name: string): string {
  const value = env(name);
  if (!value) throw new Error(`${name} not set`);
  return value;
}

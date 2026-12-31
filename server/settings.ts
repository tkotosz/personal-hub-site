export type Settings = { apiUrl: string; siteUrl: string; isIndexed: boolean; port: number };

/** The settings from the environment. A wrong one stops the start instead of showing on some page later. */
export function settingsFrom(env: Record<string, string | undefined>): Settings {
  const address = (name: string): string => {
    const value = env[name] ?? '';
    if (!/^https?:$/.test(URL.parse(value)?.protocol ?? '')) throw new Error(`${name} has to be an address such as https://example.org, not "${value}"`);
    return value.replace(/\/+$/, '');
  };
  const port = Number(env.PORT ?? '8080');
  if (!Number.isInteger(port) || port < 0 || port > 65_535) throw new Error(`PORT has to be a port, not "${env.PORT}"`);
  return { apiUrl: address('PUBLIC_API_URL'), siteUrl: address('SITE_URL'), isIndexed: env.INDEXED === 'true', port };
}

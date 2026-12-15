import { net } from 'electron';

const TIMEOUT_MS = 20_000;

// The endpoints and public client keys that ship with the Harbor CLI.
const REGISTRIES = {
  /** Harbor Hub, for datasets named `org/name`. */
  hub: {
    name: 'Harbor Hub',
    url: 'https://ofhuhcpkvzjlejydnvyd.supabase.co/rest/v1',
    key: 'sb_publishable_Z-vuQbpvpG-PStjbh4yE0Q_e-d3MTIH',
  },
  /** The older registry, for datasets with plain names like `humanevalfix`. */
  legacy: {
    name: 'The Harbor registry',
    url: 'https://hlqxxzsirfrgeqasvaps.supabase.co/rest/v1',
    key: 'sb_publishable_RGMKhIM1NKzZ8bL3qCVNuA_5TsD6rbF',
  },
};

/** Reads rows from a public Harbor registry. Works without signing in. */
export async function queryRegistry(registry: keyof typeof REGISTRIES, table: string, query: Record<string, string>): Promise<unknown> {
  const { name, url, key } = REGISTRIES[registry];
  const response = await net.fetch(`${url}/${table}?${new URLSearchParams(query)}`, {
    headers: { apikey: key },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${name} returned HTTP ${response.status}.`);
  return response.json();
}

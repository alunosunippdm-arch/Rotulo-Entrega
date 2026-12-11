const fields = 'code,product_name,product_name_pt,brands,quantity,categories_tags,nutriments,nutriscore_grade,nutrition_grades,nutrition_data_per,product_quantity_unit,image_front_url,image_front_small_url';
export class OFFRequestError extends Error {
  status: number;
  retryAt: number;
  constructor(message: string, status: number, retryAt = 0) { super(message); this.status = status; this.retryAt = retryAt; }
}
type Payload = Record<string, unknown>;
export function createOFFTransport(fetcher: typeof fetch, now: () => number = Date.now) {
  const cache = new Map<string, { data: Payload; until: number }>();
  const pending = new Map<string, Promise<Payload>>();
  const attempts: Record<'product' | 'search', number[]> = { product: [], search: [] };
  let cooldown = 0;
  function limited(until: number, upstream = false): OFFRequestError {
    const seconds = Math.max(1, Math.ceil((until - now()) / 1000));
    return new OFFRequestError(`${upstream ? 'O serviço atingiu o limite de consultas.' : 'Para evitar o limite de consultas, fizemos uma pausa preventiva.'} As novas consultas estão pausadas; aguarde cerca de ${seconds} segundos. Os dados já consultados continuam disponíveis.`, 429, until);
  }
  function canonical(input: string) {
    const url = new URL(input);
    const product = url.hostname === 'world.openfoodfacts.org' && /^\/api\/v2\/product\/\d{8,14}$/.test(url.pathname);
    const search = url.hostname === 'search.openfoodfacts.org' && url.pathname === '/search';
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !product && !search) throw new OFFRequestError('Endereço de consulta inválido.', 400);
    if (product) { url.search = ''; url.searchParams.set('fields', fields); }
    return { key: url.href, kind: product ? 'product' as const : 'search' as const };
  }
  function forCaller(task: Promise<Payload>, signal?: AbortSignal): Promise<Payload> {
    if (!signal) return task;
    if (signal.aborted) return Promise.reject(new Error('Consulta cancelada.'));
    return new Promise((resolve, reject) => {
      const abort = () => { signal.removeEventListener('abort', abort); reject(new Error('Consulta cancelada.')); };
      signal.addEventListener('abort', abort, { once: true });
      void task.then((value) => { signal.removeEventListener('abort', abort); if (!signal.aborted) resolve(value); }, (error) => { signal.removeEventListener('abort', abort); reject(error); });
    });
  }
  async function read(input: string, signal?: AbortSignal): Promise<Payload> {
    if (signal?.aborted) throw new Error('Consulta cancelada.');
    const { key, kind } = canonical(input);
    const saved = cache.get(key);
    if (saved && saved.until > now()) return saved.data;
    const shared = pending.get(key); if (shared) return forCaller(shared, signal);
    if (cooldown > now()) throw limited(cooldown, true);
    attempts[kind] = attempts[kind].filter((time) => time > now() - 60000);
    const limit = kind === 'product' ? 10 : 6;                                            
    if (attempts[kind].length >= limit) throw limited(attempts[kind][0] + 60001);
    attempts[kind].push(now());
    const task = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      try {
        const response = await fetcher(key, { signal: controller.signal, headers: { Accept: 'application/json', 'User-Agent': 'Rotulo/1.0 (mobile nutrition comparison)' } });
        if (response.status === 429) {
          const header = response.headers.get('Retry-After');
          const seconds = header !== null && /^\d+$/.test(header.trim()) ? Number(header) : null;
          const date = header ? Date.parse(header) : NaN;
          cooldown = Math.max(cooldown, now() + 60000, seconds !== null ? now() + seconds * 1000 : Number.isFinite(date) ? date : 0);
          throw limited(cooldown, true);
        }
        if (!response.ok) throw new OFFRequestError(`A consulta falhou (HTTP ${response.status}).`, response.status);
        const raw: unknown = await response.json();
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new OFFRequestError('Resposta incompleta da fonte.', 502);
        const data = raw as Payload;
        cache.delete(key); cache.set(key, { data, until: now() + 15 * 60000 });
        while (cache.size > 200) cache.delete(cache.keys().next().value!);
        return data;
      } finally { clearTimeout(timer); }
    })();
    pending.set(key, task);
    void task.then(() => pending.delete(key), () => pending.delete(key));
    return forCaller(task, signal);
  }
  return { read };
}
let fetchIdentity = globalThis.fetch;
let transport = createOFFTransport(fetchIdentity);
export function offJSON(url: string, signal?: AbortSignal) {
  if (fetchIdentity !== globalThis.fetch) { fetchIdentity = globalThis.fetch; transport = createOFFTransport(fetchIdentity); }
  return transport.read(url, signal);
}

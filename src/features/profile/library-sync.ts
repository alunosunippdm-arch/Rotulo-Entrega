import { applyLibraryAction, emptyLibrary, parseAction, parseLibrary, parseOperation, type Library, type LibraryAction, type LibraryOperation } from './library';

export type SyncState = { ready: boolean; pending: number; busy: boolean; error: string; lastSynced: string | null };
type Cache = { read: () => string | null; write: (value: string) => void };
type Options = {
  cache: Cache;
  request: (operation?: LibraryOperation) => Promise<Library>;
  publish: (library: Library, status: SyncState) => void;
};

export function createLibrarySync({ cache, request, publish }: Options) {
  let confirmed = emptyLibrary();
  let pending: LibraryOperation[] = [];
  let stopped = false;
  let running: Promise<void> | null = null;
  let status: SyncState = { ready: false, busy: false, pending: 0, error: '', lastSynced: null };
  let sequence = 0;
  const view = () => pending.reduce((state, op) => {
    try { return applyLibraryAction(state, op.action); }
    catch { return state; }                                                                                  
  }, confirmed);
  const notify = () => { if (!stopped) publish(view(), { ...status, pending: pending.length }); };
  const persist = () => cache.write(JSON.stringify({ confirmed, pending, lastSynced: status.lastSynced }));

  function change(value: LibraryAction) {
    if (stopped || !status.ready) return;
    try {
      if (pending.length >= 500) throw new Error('Sincronize suas alterações antes de salvar mais alimentos.');
      const cachedFood = (value.type === 'save' || value.type === 'compare') ? view().foods[value.code] : undefined;
      const action = parseAction(cachedFood ? { ...value, food: cachedFood } : value);
      applyLibraryAction(view(), action);
      const operation = { id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${++sequence}`, action };
      pending.push(operation);
      try { persist(); } catch { pending.pop(); throw new Error('Não foi possível salvar neste aparelho. Libere espaço e tente novamente.'); }
      status.error = ''; notify(); void sync();
    } catch (error) { status.error = error instanceof Error ? error.message : 'Não foi possível salvar.'; notify(); }
  }

  function sync(): Promise<void> {
    if (stopped) return Promise.resolve();
    if (running) return running;
    status.busy = true; status.error = ''; notify();
    running = (async () => {
      try {
        const remote = parseLibrary(await request());
        if (stopped) return;
        confirmed = remote; persist(); notify();
        while (!stopped && pending.length) {
          const operation = pending[0];
          let next;
          try { next = parseLibrary(await request(operation)); }
          catch (error) {
            if (stopped) return;
            if (error && typeof error === 'object' && 'status' in error && error.status === 400) {
              pending.shift(); persist();
              status.error = 'Uma alteração foi recusada pelo servidor. Confira seus favoritos e os limites do perfil.';
              notify(); continue;
            }
            throw error;
          }
          if (stopped) return;
          confirmed = next; pending.shift(); persist(); notify();
        }
        if (!stopped) { status.lastSynced = new Date().toISOString(); persist(); }
      } catch (error) {
        if (!stopped) status.error = error instanceof Error ? error.message : 'Não foi possível sincronizar. Suas alterações continuam neste aparelho.';
      } finally {
        status.busy = false; running = null; notify();
      }
    })();
    return running;
  }

  function start() {
    try {
      const raw = cache.read();
      if (raw) {
        const saved = JSON.parse(raw);
        confirmed = parseLibrary(saved.confirmed);
        if (!Array.isArray(saved.pending) || saved.pending.length > 500) throw new Error('Fila inválida.');
        pending = saved.pending.map(parseOperation);
        status.lastSynced = typeof saved.lastSynced === 'string' ? saved.lastSynced : null;
        view();
      }
    } catch { confirmed = emptyLibrary(); pending = []; status.error = 'A cópia local não pôde ser aberta. Tentaremos recuperar os dados do servidor.'; }
    status.ready = true; notify(); void sync();
  }
  return { start, change, sync, stop: () => { stopped = true; } };
}

export type VoiceState = { status: 'idle' | 'loading' | 'speaking' | 'paused'; text: string; error: string; owner?: string };
type Callbacks = { onDone: () => void; onStopped: () => void; onError: () => void; onStart: () => void };
export type VoiceDriver = {
  stop: () => Promise<unknown>;
  prepare?: () => Promise<unknown>;
  speak: (text: string, callbacks: Callbacks) => void;
  pause?: () => Promise<unknown>;
  resume?: () => Promise<unknown>;
};
export function createVoiceController(driver: VoiceDriver, options: { startTimeoutMs?: number } = {}) {
  let version = 0;
  let state: VoiceState = { status: 'idle', text: '', error: '' };
  let startTimer: ReturnType<typeof setTimeout> | undefined;
  const clearStartTimer = () => { if (startTimer !== undefined) clearTimeout(startTimer); startTimer = undefined; };
  const listeners = new Set<() => void>();
  const publish = (next: VoiceState) => { state = next; listeners.forEach((notify) => notify()); };
  async function stop(owner?: string) {
    if (owner !== undefined && state.owner !== owner) return;
    version += 1; clearStartTimer();
    publish({ status: 'idle', text: '', error: '' });
    try { await driver.stop(); } catch {                               }
  }
  async function read(text: string, owner?: string) {
    if (!text.trim()) return;
    const current = ++version;
    clearStartTimer();
    publish({ status: 'loading', text, error: '', owner });
    const update = (status: VoiceState['status'], error = '') => {
      if (current !== version) return;
      if (status !== 'loading') clearStartTimer();
      publish({ status, text, error, owner });
    };
    startTimer = setTimeout(() => {
      if (current !== version) return;
      version += 1; clearStartTimer();
      publish({ status: 'idle', text, owner, error: 'O áudio não iniciou. Confira o volume e a saída de som e tente novamente. O texto continua disponível.' });
      void driver.stop().catch(() => {});
    }, options.startTimeoutMs ?? 6000);
    try {
      await driver.stop();
      if (current !== version) return;
      await driver.prepare?.();
      if (current !== version) return;
      driver.speak(text, {
        onStart: () => update('speaking'), onDone: () => update('idle'), onStopped: () => update('idle'),
        onError: () => update('idle', 'Não foi possível reproduzir. O mesmo conteúdo está disponível em texto.'),
      });
    } catch { update('idle', 'Não foi possível iniciar o áudio. Confira o som do aparelho e tente novamente.'); }
  }
  async function pauseOrResume(owner?: string) {
    if (owner !== undefined && state.owner !== owner) return;
    if (state.status !== 'speaking' && state.status !== 'paused') return;
    const current = version, resume = state.status === 'paused';
    const action = resume ? driver.resume : driver.pause;
    if (!action) return;
    try {
      await action();
      if (current === version && ['speaking', 'paused'].includes(state.status)) publish({ ...state, status: resume ? 'speaking' : 'paused' });
    } catch { if (current === version) publish({ ...state, error: 'Não foi possível pausar ou continuar. Você pode parar e ouvir novamente.' }); }
  }
  return { read, stop, pauseOrResume, getSnapshot: () => state, subscribe: (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; } };
}

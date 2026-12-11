const key = 'rotulo-backend-session-v1';
export const sessionStorage = {
  async read() {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage.getItem(key);
  },
  async write(value: string) { if (typeof window !== 'undefined') window.sessionStorage.setItem(key, value); },
  async clear() { if (typeof window !== 'undefined') window.sessionStorage.removeItem(key); },
};

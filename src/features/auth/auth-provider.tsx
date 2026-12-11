import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { APIError, apiConfigurationError, authRequest, parseSession, validateCredentials, type AuthSession } from './auth-api';
import { sessionStorage } from './session-storage';

export const authConfig = {
  url: (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, ''),
};
const configured = Boolean(authConfig.url);
const configurationError = apiConfigurationError(authConfig.url, Platform.OS !== 'web');
type AuthContextValue = {
  session: AuthSession | null;
  ready: boolean;
  configured: boolean;
  configurationError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const current = useRef<AuthSession | null>(null);
  const revision = useRef(0);
  const refreshing = useRef<Promise<AuthSession> | null>(null);

  async function commit(next: AuthSession | null) {
    current.current = next;
    setSession(next);
    try {
      if (next) await sessionStorage.write(JSON.stringify(next));
      else await sessionStorage.clear();
    } catch {                                                                             }
  }

  async function refresh(saved: AuthSession): Promise<AuthSession> {
    if (refreshing.current) return refreshing.current;
    const version = revision.current;
    const pending = (async () => {
      const data = await authRequest(authConfig.url, 'refresh', { refresh_token: saved.refresh_token });
      const next = parseSession(data);
      if (!next || version !== revision.current) throw new Error('Entre novamente para continuar.');
      await commit(next);
      return next;
    })();
    refreshing.current = pending;
    try { return await pending; } finally { if (refreshing.current === pending) refreshing.current = null; }
  }

  async function getAccessToken() {
    const saved = current.current;
    if (!saved) throw new Error('Entre na sua conta para usar a IA.');
    if (saved.expires_at > Date.now() / 1000 + 90) return saved.access_token;
    try { return (await refresh(saved)).access_token; }
    catch (error) {
      if (error instanceof APIError && error.status === 401) { revision.current += 1; await commit(null); throw new Error('Sua sessão expirou. Entre novamente.'); }
      throw error;
    }
  }

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const raw = await sessionStorage.read();
        const saved = raw ? parseSession(JSON.parse(raw)) : null;
        if (configured && saved) {
          await commit(saved);
          try { await refresh(saved); }
          catch (error) { if (error instanceof APIError && error.status === 401) await commit(null); }
        }
      } catch { if (active) await commit(null); }
      finally { if (active) setReady(true); }
    }
    void restore();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && current.current) void getAccessToken().catch(() => undefined);
    });
    return () => { active = false; revision.current += 1; subscription.remove(); };
  }, []);

  async function signIn(email: string, password: string) {
    if (configurationError) throw new Error(configurationError);
    const invalid = validateCredentials(email, password);
    if (invalid) throw new Error(invalid);
    const version = ++revision.current;
    const data = await authRequest(authConfig.url, 'login', { email: email.trim(), password });
    const next = parseSession(data);
    if (version !== revision.current) throw new Error('O acesso foi cancelado. Tente novamente.');
    if (!next) throw new Error('O serviço não confirmou uma sessão. Tente novamente.');
    await commit(next);
  }
  async function signUp(email: string, password: string) {
    if (configurationError) throw new Error(configurationError);
    const invalid = validateCredentials(email, password, true);
    if (invalid) throw new Error(invalid);
    await authRequest(authConfig.url, 'signup', { email: email.trim(), password });
  }
  async function signOut() {
    const token = current.current?.access_token;
    revision.current += 1;
    await commit(null);
    if (token) {
      try { await authRequest(authConfig.url, 'logout', {}, token); }
      catch {                                                                       }
    }
  }

  return <AuthContext.Provider value={{ session, ready, configured, configurationError, signIn, signUp, signOut, getAccessToken }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider ausente.');
  return value;
}

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { apiRequest } from '../auth/auth-api';
import { authConfig, useAuth } from '../auth/auth-provider';
import { storage } from '@/lib/storage';
import { setLibraryActions, useFoodStore } from '../food/store/food-store';
import { emptyLibrary, parseLibrary, type LibraryOperation } from './library';
import { createLibrarySync, type SyncState } from './library-sync';

const initial: SyncState = { ready: false, pending: 0, busy: false, error: '', lastSynced: null };
const ProfileContext = createContext<{ owner: string | null; status: SyncState; sync: () => Promise<void> }>({ owner: null, status: initial, sync: async () => {} });

export function ProfileProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const userId = auth.session?.user.id ?? null;
  const latestAuth = useRef(auth); latestAuth.current = auth;
  const [state, setState] = useState<{ owner: string | null; status: SyncState }>({ owner: null, status: initial });
  const engine = useRef<ReturnType<typeof createLibrarySync> | null>(null);
  useEffect(() => {
    useFoodStore.setState({ ...emptyLibrary(), alternatives: {} });
    if (!userId) { setState({ owner: null, status: initial }); return; }
    const key = `rotulo-profile-v1:${authConfig.url}:${userId}`;
    let active = true;
    const current = createLibrarySync({
      cache: { read: () => storage.getString(key) ?? null, write: (value) => storage.set(key, value) },
      request: async (operation?: LibraryOperation) => {
        const token = await latestAuth.current.getAccessToken();
        if (!active || latestAuth.current.session?.user.id !== userId) throw new Error('A conta foi alterada.');
        const response = await apiRequest(authConfig.url, '/profile/library', operation, token) as { library?: unknown };
        return parseLibrary(response?.library);
      },
      publish: (library, status) => {
        if (!active) return;
        useFoodStore.setState(library);
        setState({ owner: userId, status });
      },
    });
    engine.current = current; setLibraryActions(current.change); current.start();
    const subscription = AppState.addEventListener('change', (next) => { if (next === 'active') void current.sync(); });
    const timer = setInterval(() => { if (AppState.currentState === 'active') void current.sync(); }, 60000);
    return () => {
      active = false; current.stop(); engine.current = null; setLibraryActions(null);
      subscription.remove(); clearInterval(timer);
      useFoodStore.setState({ ...emptyLibrary(), alternatives: {} });
    };
  }, [userId]);
  return <ProfileContext.Provider value={{ ...state, sync: () => engine.current?.sync() ?? Promise.resolve() }}>{children}</ProfileContext.Provider>;
}

export const useProfile = () => useContext(ProfileContext);

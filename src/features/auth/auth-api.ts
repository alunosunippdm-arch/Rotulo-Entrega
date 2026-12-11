export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email: string };
}

export class APIError extends Error {
  readonly status: number;
  constructor(message: string, status = 0) { super(message); this.status = status; }
}

export function apiConfigurationError(url: string, native = false): string | null {
  if (!url) return 'O acesso por conta ainda não foi ativado. Configure o servidor antes de entrar.';
  try {
    const value = new URL(url);
    if (!['http:', 'https:'].includes(value.protocol) || value.username || value.password || value.search || value.hash) return 'O endereço do servidor não é válido.';
    if (native && (value.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(value.hostname))) return 'O app instalado precisa do endereço HTTPS do servidor. A configuração atual funciona apenas no computador.';
  } catch { return 'O endereço do servidor não é válido.'; }
  return null;
}

export function validateCredentials(email: string, password: string, signup = false): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Informe um e-mail válido.';
  if (!password || (signup && password.length < 10)) return signup ? 'Use uma senha com pelo menos 10 caracteres.' : 'Informe sua senha.';
  if (password.length > 128 || email.length > 254) return 'Confira o tamanho do e-mail e da senha.';
  return null;
}

export function parseSession(value: unknown): AuthSession | null {
  if (!value || typeof value !== 'object') return null;
  const s = value as Record<string, unknown>;
  const user = s.user as Record<string, unknown> | undefined;
  if (typeof s.access_token !== 'string' || !s.access_token || typeof s.refresh_token !== 'string' || !s.refresh_token || !user || typeof user.id !== 'string' || !user.id || typeof user.email !== 'string') return null;
  const expiresAt = typeof s.expires_at === 'number' ? s.expires_at : Date.now() / 1000 + (typeof s.expires_in === 'number' ? s.expires_in : 3600);
  if (!Number.isFinite(expiresAt) || expiresAt <= 0) return null;
  return { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: expiresAt, user: { id: user.id, email: user.email } };
}

export async function authRequest(url: string, path: string, body?: object, token?: string): Promise<unknown> {
  return apiRequest(url, `/auth/${path}`, body, token);
}

export async function apiRequest(url: string, path: string, body?: object, token?: string): Promise<unknown> {
  const invalid = apiConfigurationError(url);
  if (invalid) throw new APIError(invalid);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const response = await fetch(`${url.replace(/\/$/, '')}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 429) throw new APIError('Muitas tentativas. Aguarde um pouco antes de tentar novamente.', 429);
      if (response.status >= 500) throw new APIError('O serviço de acesso está indisponível. Tente novamente mais tarde.', response.status);
      if (path.startsWith('/profile/')) throw new APIError(response.status === 401 ? 'Entre novamente para sincronizar seus alimentos.' : 'Não foi possível salvar a alteração no perfil. Tente sincronizar novamente.', response.status);
      throw new APIError('Não foi possível validar o acesso. Confira o e-mail, a senha e tente novamente.', response.status);
    }
    if (response.status === 204) return {};
    try { return await response.json(); }
    catch { throw new APIError('O servidor enviou uma resposta inválida. Tente novamente.'); }
  } catch (error) {
    if (error instanceof APIError) throw error;
    throw new APIError(controller.signal.aborted ? 'O servidor demorou para responder. Tente novamente.' : 'Não foi possível conectar ao servidor. Confira sua conexão e tente novamente.');
  } finally { clearTimeout(timer); }
}

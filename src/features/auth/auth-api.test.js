import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { authRequest, parseSession, validateCredentials, apiConfigurationError } from './auth-api';

describe('authentication', () => {
  test('validates email and signup password length', () => {
    assert.match(validateCredentials('invalid', 'longpassword', true), /e-mail/);
    assert.match(validateCredentials('ryan@example.com', 'short', true), /10 caracteres/);
    assert.equal(validateCredentials('ryan@example.com', 'test-only-password', true), null);
  });
  test('a user object without tokens is never a logged-in session', () => {
    assert.equal(parseSession({ user: { id: 'user', email: 'r@example.com' } }), null);
  });
  test('missing configuration never grants access', async () => {
    await assert.rejects(authRequest('', 'login', {}), /não foi ativado/);
  });
  test('invalid password is rejected without revealing whether email exists', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 400 }));
    await assert.rejects(authRequest('https://test.invalid', 'login', {}), /Não foi possível validar/);
  });
  test('rate limiting is distinguished from credentials', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 429 }));
    await assert.rejects(authRequest('https://test.invalid', 'login', {}), /Muitas tentativas/);
  });
  test('valid token response creates a session', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ access_token: 'test-access', refresh_token: 'test-refresh', expires_in: 3600, user: { id: 'test-user', email: 'r@example.com' } }), { status: 200 }));
    const session = parseSession(await authRequest('https://test.invalid', 'login', {}));
    assert.equal(session.user.id, 'test-user');
    assert.ok(session.expires_at > Date.now() / 1000);
  });
  test('installed apps reject localhost and unencrypted API configuration', () => {
    assert.match(apiConfigurationError('http://localhost:3001', true), /HTTPS/);
    assert.match(apiConfigurationError('http://192.168.0.207:3001', true), /HTTPS/);
    assert.equal(apiConfigurationError('https://api.example.com', true), null);
    assert.equal(apiConfigurationError('http://localhost:3001'), null);
    assert.ok(apiConfigurationError('https://user:secret@example.com'));
    assert.ok(apiConfigurationError('not a URL'));
  });
  test('native connection errors become readable messages without Swift internals', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => { throw new Error('UnexpectedException ExpoModulesCore/Promise.swift:56'); });
    await assert.rejects(authRequest('https://test.invalid', 'login', {}), (error) => {
      assert.equal(error.status, 0); assert.match(error.message, /conectar ao servidor/);
      assert.equal(error.message.includes('Swift'), false); return true;
    });
  });
  test('timeout is different from invalid credentials', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    t.mock.method(globalThis, 'fetch', async (_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('native abort')), { once: true });
    }));
    const pending = assert.rejects(authRequest('https://test.invalid', 'login', {}), /demorou para responder/);
    t.mock.timers.tick(90000); await pending;
  });
  test('HTTP rejection keeps its status and malformed success never creates a session', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 401 }));
    await assert.rejects(authRequest('https://test.invalid', 'login', {}), (error) => error.status === 401);
    t.mock.method(globalThis, 'fetch', async () => new Response('not json', { status: 200 }));
    await assert.rejects(authRequest('https://test.invalid', 'login', {}), /resposta inválida/);
    assert.equal(parseSession({ access_token: '', refresh_token: 'r', user: { id: 'u', email: 'e' } }), null);
  });
});

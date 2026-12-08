import { describe, expect, it, beforeEach } from 'vitest';
import { checkRemote, remoteEnabled } from './remote';

const store: Record<string, string> = {};
beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } } as Storage;
});
const reply = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

describe('Deep Cover remote checker (client)', () => {
  it('is off without an address', async () => {
    expect(remoteEnabled('')).toBe(false);
    expect(await checkRemote('bandindo', 'Sebutkan band', 'seen', '')).toBeNull();
  });
  it('turns an accepted verdict into an answer and remembers it', async () => {
    let calls = 0;
    const f = (async () => { calls++; return { ok: true, json: async () => ({ valid: true, name: 'the marbles', tier: 4 }) }; }) as unknown as typeof fetch;
    const a = await checkRemote('bandindo', 'Sebutkan band', 'Marbles', 'https://x.dev', f);
    expect(a).toMatchObject({ name: 'the marbles', tier: 4, mole: false });
    await checkRemote('bandindo', 'Sebutkan band', 'marbles!', 'https://x.dev', f);
    expect(calls).toBe(1);
  });
  it('rejects, and fails safe', async () => {
    expect(await checkRemote('bandindo', 'Sebutkan band', 'asdfgh', 'https://x.dev', reply({ valid: false, name: 'asdfgh', tier: 3 }))).toBeNull();
    expect(await checkRemote('bandindo', 'Sebutkan band', 'seen', 'https://x.dev', reply({ error: 'daily limit' }, false))).toBeNull();
    const boom = (async () => { throw new Error('offline'); }) as unknown as typeof fetch;
    expect(await checkRemote('bandindo', 'Sebutkan band', 'seen2', 'https://x.dev', boom)).toBeNull();
  });
  it('a busy checker is asked once more (a party asking at the same moment)', async () => {
    let calls = 0;
    const f = (async () => { calls++; return calls === 1 ? { ok: false, status: 503, json: async () => ({ error: 'busy' }), clone: () => ({ text: async () => 'busy' }) } : { ok: true, status: 200, json: async () => ({ valid: true, name: 'dewa 19', tier: 2 }) }; }) as unknown as typeof fetch;
    const a = await checkRemote('bandindo', 'Sebutkan band', 'Dewa', 'https://x.dev', f);
    expect(calls).toBe(2);
    expect(a).toMatchObject({ name: 'dewa 19', tier: 2 });
  });
  it('the day\'s limit is not retried', async () => {
    let calls = 0;
    const f = (async () => { calls++; return { ok: false, status: 429, json: async () => ({ error: 'daily limit' }), clone: () => ({ text: async () => '{"error":"daily limit"}' }) }; }) as unknown as typeof fetch;
    expect(await checkRemote('bandindo', 'Sebutkan band', 'Padi', 'https://x.dev', f)).toBeNull();
    expect(calls).toBe(1);
  });
});

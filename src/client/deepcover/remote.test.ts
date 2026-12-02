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
});

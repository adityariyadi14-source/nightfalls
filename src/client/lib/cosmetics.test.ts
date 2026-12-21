import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// a tiny in-memory localStorage so prefs work under node
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const { pull, itemById, slotOf, RARITY_ORDER } = await import('./cosmetics');
const { setPrefs } = await import('./prefs');

describe('the December banners, on 16 December before the new rotation', () => {
  beforeEach(() => { vi.useFakeTimers({ now: Date.parse('2026-12-16T12:00:00+07:00'), toFake: ['Date'] }); });
  afterEach(() => { vi.useRealTimers(); });
describe('Owl’s Vigil, the limited Luna banner', () => {
  beforeEach(() => setPrefs({ lunaShards: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {} } as any));
  it('only ever drops Luna skins, and its Mythicals are the owl or a standard Luna one', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 300 }, () => pull(10, 'vigil', rng)!).flat();
    expect(got.every((r) => slotOf(r.frame) === 'moth')).toBe(true);
    const myth = got.filter((r) => r.frame.rarity === 'mythical');
    expect(myth.length).toBeGreaterThan(0);
    expect(myth.some((r) => r.frame.id === 'moth-owl')).toBe(true);
    expect(got.some((r) => r.frame.id === 'moth-firefly')).toBe(true);
  });
  it('the standard Luna banner never gives the limited skins', () => {
    let seed = 7;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 300 }, () => pull(10, 'luna', rng)!).flat();
    expect(got.some((r) => r.frame.id === 'moth-owl' || r.frame.id === 'moth-firefly')).toBe(false);
    expect(itemById('moth-owl')?.moth?.shape).toBe('owl');
  });
});

describe('Ribbon & Lace: choosing which Mythical to get', () => {
  const run = (target?: string) => {
    setPrefs({ fates: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, mythicTargets: target ? { charm: target } : {} } as any);
    let seed = 11;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 400 }, () => pull(10, 'charm', rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id);
  };
  it('a won 50/50 gives the chosen Mythical every time', () => {
    const won = run('charm-lace');
    expect(won.length).toBeGreaterThan(3);
    expect(won.every((id) => id === 'charm-lace')).toBe(true);
  });
  it('without a choice, either featured Mythical can come', () => {
    const won = new Set(run());
    expect(won.has('charm-lace') && won.has('charm-kitten')).toBe(true);
  });
});

describe('the quiet welcome Mythical for signed-in accounts', () => {
  const fresh = (extra: Record<string, unknown> = {}) => setPrefs({ fates: 100000, moonShards: 100000, owned: [], pulls: 0, pity: 0, mythicPity: 0, mythicPityStd: 0, mythicGuaranteed: false, bannerPity: {}, mythicTargets: {}, luckyAt: undefined, luckyDone: undefined, cloudUid: 'u1', ...extra } as any);
  const firstMythic = (banner: string, seed0: number) => {
    let seed = seed0;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = [...pull(10, banner as any, rng)!, ...pull(10, banner as any, rng)!];
    return got.findIndex((r) => r.frame.rarity === 'mythical');
  };
  it('always brings a Mythical within the first 20 pulls, never before the 10th unless luck does', () => {
    for (let s = 1; s <= 60; s++) {
      fresh();
      const at = firstMythic('moon', s * 977);
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThan(20);
    }
  });
  it('on a limited banner the welcome Mythical is won about a quarter of the time', () => {
    let won = 0, n = 0;
    for (let s = 1; s <= 400; s++) {
      fresh();
      let seed = s * 7919;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const got = [...pull(10, 'charm', rng)!, ...pull(10, 'charm', rng)!].filter((r) => r.frame.rarity === 'mythical');
      if (!got.length) continue;
      n++;
      if (!got[0].lost) won++;
    }
    expect(n).toBe(400);
    expect(won / n).toBeGreaterThan(0.17);
    expect(won / n).toBeLessThan(0.33);
  });
  it('happens once: after it, pulls are back to the normal odds', () => {
    fresh();
    firstMythic('moon', 31);
    expect((globalThis as any).localStorage.getItem('nightfall.prefs.v1')).toContain('"luckyDone":true');
  });
  it('guests and accounts past their 20th pull get nothing extra', () => {
    fresh({ cloudUid: undefined });
    let seed = 5;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    pull(10, 'moon', rng);
    expect((globalThis as any).localStorage.getItem('nightfall.prefs.v1')).not.toContain('"luckyAt"');
    fresh({ pulls: 40 });
    pull(10, 'moon', rng);
    expect((globalThis as any).localStorage.getItem('nightfall.prefs.v1')).toContain('"luckyDone":true');
  });
});

describe('Blood Oath, the limited Mafia card banner', () => {
  beforeEach(() => setPrefs({ moonShards: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined, luckyAt: undefined, luckyDone: undefined } as any));
  it('only drops Mafia cards; its Mythicals are the contract or a standard card one', () => {
    let seed = 3;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 300 }, () => pull(10, 'oath', rng)!).flat();
    expect(got.every((r) => slotOf(r.frame) === 'card')).toBe(true);
    const myth = got.filter((r) => r.frame.rarity === 'mythical');
    expect(myth.some((r) => r.frame.id === 'card-contract')).toBe(true);
    expect(myth.every((r) => r.frame.id === 'card-contract' || r.lost)).toBe(true);
    expect(got.some((r) => r.frame.id === 'card-revolver')).toBe(true);
  });
  it('the standard Moonlit Deck never gives the limited cards', () => {
    let seed = 9;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 300 }, () => pull(10, 'moon', rng)!).flat();
    expect(got.some((r) => r.frame.id === 'card-contract' || r.frame.id === 'card-revolver')).toBe(false);
  });
});

describe('Sweet Dreams, the cute limited Luna banner', () => {
  beforeEach(() => setPrefs({ lunaShards: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined, luckyAt: undefined, luckyDone: undefined } as any));
  const CUTE = ['moth-bunny', 'moth-kitty', 'moth-strawberry', 'moth-cottoncandy', 'moth-honeybee', 'moth-peach', 'moth-lavender', 'moth-mintchoco', 'moth-lemon', 'moth-blueberry'];
  it('drops its two Mythicals, three Legendaries and five Epics, and only Luna skins', () => {
    let seed = 5;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 600 }, () => pull(10, 'dream', rng)!).flat();
    expect(got.every((r) => slotOf(r.frame) === 'moth')).toBe(true);
    for (const id of CUTE) expect(got.some((r) => r.frame.id === id)).toBe(true);
    // about half of the Epics are the banner's own
    const epics = got.filter((r) => r.frame.rarity === 'epic');
    const own = epics.filter((r) => CUTE.includes(r.frame.id)).length / epics.length;
    expect(own).toBeGreaterThan(0.4);
    expect(own).toBeLessThan(0.6);
  });
  it('none of them ever drop on another Luna banner', () => {
    let seed = 13;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = [...Array.from({ length: 300 }, () => pull(10, 'luna', rng)!).flat(), ...Array.from({ length: 300 }, () => pull(10, 'vigil', rng)!).flat()];
    expect(got.some((r) => CUTE.includes(r.frame.id))).toBe(false);
  });
});

describe('Sweet Heist, Sticker Party and the bigger Blood Oath', () => {
  beforeEach(() => setPrefs({ moonShards: 100000, lupShards: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined, luckyAt: undefined, luckyDone: undefined } as any));
  const roll = (banner: string, seed0: number, n = 600) => { let seed = seed0; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); return Array.from({ length: n }, () => pull(10, banner as any, rng)!).flat(); };
  const SWEET = ['card-catburglar', 'card-donut', 'card-bunnyboss', 'card-duckie', 'card-hamster', 'card-paws', 'card-berry', 'card-heartlock', 'card-cloud', 'card-candy'];
  const STICK = ['pol-kitty', 'pol-bakery', 'pol-stickers', 'pol-rainbow', 'pol-bubbles', 'pol-bubblegum', 'pol-lemonade', 'pol-matcha', 'pol-lavmilk', 'pol-peachsoda'];
  const OATH = ['card-contract', 'card-revolver', 'card-cigar', 'card-bullets', 'card-fedora'];
  it('each banner can give all of its own, and only its slot', () => {
    const sweet = roll('sweet', 21); const stick = roll('sticker', 23); const oath = roll('oath', 25);
    for (const id of SWEET) expect(sweet.some((r) => r.frame.id === id)).toBe(true);
    for (const id of STICK) expect(stick.some((r) => r.frame.id === id)).toBe(true);
    for (const id of OATH) expect(oath.some((r) => r.frame.id === id)).toBe(true);
    expect(sweet.every((r) => slotOf(r.frame) === 'card') && oath.every((r) => slotOf(r.frame) === 'card')).toBe(true);
    expect(stick.every((r) => slotOf(r.frame) === 'polaroid')).toBe(true);
  });
  it('limited skins never leak into another banner', () => {
    const sweet = roll('sweet', 31, 300), oath = roll('oath', 33, 300), moon = roll('moon', 35, 300), lup = roll('lup', 37, 300);
    expect(sweet.some((r) => OATH.includes(r.frame.id))).toBe(false);
    expect(oath.some((r) => SWEET.includes(r.frame.id))).toBe(false);
    expect(moon.some((r) => SWEET.includes(r.frame.id) || OATH.includes(r.frame.id))).toBe(false);
    expect(lup.some((r) => STICK.includes(r.frame.id))).toBe(false);
  });
});

describe('Owl’s Vigil, grown', () => {
  beforeEach(() => setPrefs({ lunaShards: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined, luckyAt: undefined, luckyDone: undefined } as any));
  const NEW = ['moth-bat', 'moth-wisp', 'moth-glowcap', 'moth-pine', 'moth-dewdrop', 'moth-mossy', 'moth-bark2'];
  it('can give the Moonlit Bat, the two new Legendaries and the four Epics, and they stay on this banner', () => {
    let seed = 41;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 600 }, () => pull(10, 'vigil', rng)!).flat();
    for (const id of NEW) expect(got.some((r) => r.frame.id === id)).toBe(true);
    let s2 = 43;
    const rng2 = () => ((s2 = (s2 * 16807) % 2147483647) / 2147483647);
    const other = [...Array.from({ length: 300 }, () => pull(10, 'luna', rng2)!).flat(), ...Array.from({ length: 300 }, () => pull(10, 'dream', rng2)!).flat()];
    expect(other.some((r) => NEW.includes(r.frame.id))).toBe(false);
  });
});

describe('Aurora, the limited frame banner that replaced Galaxy Rift', () => {
  beforeEach(() => setPrefs({ fates: 100000, stdFates: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, mythicTargets: {} } as any));
  it('its Mythical wins are Aurora frames, its Legendaries and Epics include the Aurora ones, and only frames drop', () => {
    let seed = 3;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 300 }, () => pull(10, 'aurora', rng)!).flat();
    expect(got.every((r) => slotOf(r.frame) === 'frame')).toBe(true);
    const wins = got.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id);
    expect(wins.length).toBeGreaterThan(0);
    expect(wins.every((id) => id === 'aurora-veil' || id === 'aurora-star')).toBe(true);
    expect(got.some((r) => r.frame.id === 'aurora-fox' || r.frame.id === 'aurora-crown' || r.frame.id === 'aurora-fern')).toBe(true);
    expect(got.some((r) => r.frame.id.startsWith('aurora-') && r.frame.rarity === 'epic')).toBe(true);
  });
  it('the standard banner never gives Aurora frames', () => {
    let seed = 9;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const got = Array.from({ length: 200 }, () => pull(10, 'standard', rng)!).flat();
    expect(got.some((r) => r.frame.id.startsWith('aurora-'))).toBe(false);
  });
});

describe('the frame rotation: scheduled banners, no pick on 2-week banners, the wish history', () => {
  it('a scheduled banner opens at its start and closes at its end', async () => {
    const { bannerOpen } = await import('./cosmetics');
    const b = { id: 'aurora', slot: 'frame', name: 'x', mythical: 0.2, featured: [], startsAt: 1000, endsAt: 2000 } as any;
    expect(bannerOpen(b, 999)).toBe(false);
    expect(bannerOpen(b, 1000)).toBe(true);
    expect(bannerOpen(b, 1999)).toBe(true);
    expect(bannerOpen(b, 2000)).toBe(false);
  });
  it('a 2-week banner ignores a picked Mythical: a won 50/50 gives either one', async () => {
    const { BANNERS, canPick } = await import('./cosmetics');
    const aurora = BANNERS.find((b) => b.id === 'aurora')!;
    const was = aurora.track;
    aurora.track = 'fortnight';
    try {
      expect(canPick(aurora)).toBe(false);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: true, mythicTargets: { aurora: 'aurora-veil' }, bannerPity: {} } as any);
      let seed = 5;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const ids = new Set<string>();
      for (let k = 0; k < 400 && ids.size < 2; k++) {
        setPrefs({ mythicGuaranteed: true } as any);
        for (const r of pull(10, 'aurora', rng)!) if (r.frame.rarity === 'mythical' && !r.lost) ids.add(r.frame.id);
      }
      expect([...ids].sort()).toEqual(['aurora-star', 'aurora-veil']);
    } finally { aurora.track = was; }
  });
  it('every pull is written to the wish history with the pity it came at', async () => {
    const { wishHistory } = await import('./cosmetics');
    setPrefs({ fates: 1000, owned: [], pity: 48, mythicPity: 0, mythicGuaranteed: false, wishLog: [] } as any);
    const got = pull(10, 'aurora', () => 0.99)!;
    const h = wishHistory();
    expect(h.length).toBe(10);
    expect(h[h.length - 1].id).toBe(got[0].frame.id);
    const leg = h.find((e) => itemById(e.id)?.rarity === 'legendary');
    expect(leg?.pity).toBe(50);
    expect(h.every((e) => e.banner === 'aurora')).toBe(true);
  });
});

});

describe('Starlit Observatory, the first 2-week banner', () => {
  it('is closed before 17 December and from 31 December (Jakarta midnight), open between', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const b = BANNERS.find((x) => x.id === 'observatory')!;
    expect(b.track).toBe('fortnight');
    expect(bannerOpen(b, Date.parse('2026-12-16T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b, Date.parse('2026-12-17T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b, Date.parse('2026-12-30T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(b, Date.parse('2026-12-31T00:00:00+07:00'))).toBe(false);
  });
  it('drops only frames; a won 50/50 is any of its three Mythicals; its skins stay on it', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2026-12-20T12:00:00+07:00'), toFake: ['Date'] });
    try {
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { observatory: 'obs-nebula' } } as any);
      let seed = 11;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const got = Array.from({ length: 400 }, () => pull(10, 'observatory', rng)!).flat();
      expect(got.every((r) => slotOf(r.frame) === 'frame')).toBe(true);
      const won = new Set(got.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id));
      expect([...won].filter((id) => id.startsWith('obs-')).sort()).toEqual(['obs-clockmoon', 'obs-cometcrown', 'obs-nebula']);
      for (const id of ['obs-comettail', 'obs-dots']) expect(got.some((r) => r.frame.id === id)).toBe(true);
      setPrefs({ stdFates: 100000 } as any);
      const std = Array.from({ length: 200 }, () => pull(10, 'standard', rng)!).flat();
      expect(std.some((r) => r.frame.id.startsWith('obs-'))).toBe(false);
    } finally { vi.useRealTimers(); }
  });
});

describe('Abyss (21 days, from 17 December) and Swan Lake Garden (2 weeks, from 31 December)', () => {
  it('open on schedule: Abyss 17 December to 7 January, Swan 31 December to 14 January', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const at = (s: string) => Date.parse(s);
    const swan = BANNERS.find((x) => x.id === 'swan')!, abyss = BANNERS.find((x) => x.id === 'abyss')!, obs = BANNERS.find((x) => x.id === 'observatory')!;
    expect(bannerOpen(abyss, at('2026-12-16T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(abyss, at('2026-12-17T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(swan, at('2026-12-30T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(obs, at('2026-12-30T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(swan, at('2026-12-31T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(swan, at('2027-01-14T00:00:00+07:00'))).toBe(false);
    expect(bannerOpen(abyss, at('2027-01-06T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(abyss, at('2027-01-07T00:00:00+07:00'))).toBe(false);
  });
  it('Abyss gives the picked Mythical on a won 50/50; Swan gives any of its three', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2027-01-03T12:00:00+07:00'), toFake: ['Date'] });
    try {
      let seed = 3;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { abyss: 'abyss-angler', swan: 'swan-koi' } } as any);
      const a = Array.from({ length: 300 }, () => pull(10, 'abyss', rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost);
      expect(a.length).toBeGreaterThan(0);
      expect(a.every((r) => r.frame.id === 'abyss-angler')).toBe(true);
      const s = new Set(Array.from({ length: 400 }, () => pull(10, 'swan', rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id));
      expect([...s].sort()).toEqual(['swan-black', 'swan-koi', 'swan-sakura']);
    } finally { vi.useRealTimers(); }
  });
});

describe('Neon Carnival (2 weeks), from 14 January', () => {
  it('opens as Swan Lake Garden closes and ends on 28 January', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const at = (s: string) => Date.parse(s);
    const carn = BANNERS.find((x) => x.id === 'carnival')!, swan = BANNERS.find((x) => x.id === 'swan')!;
    expect(bannerOpen(carn, at('2027-01-13T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(swan, at('2027-01-13T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(carn, at('2027-01-14T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(swan, at('2027-01-14T00:00:00+07:00'))).toBe(false);
    expect(bannerOpen(carn, at('2027-01-27T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(carn, at('2027-01-28T00:00:00+07:00'))).toBe(false);
  });
  it('a won 50/50 gives one of its three Mythicals at random', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2027-01-20T12:00:00+07:00'), toFake: ['Date'] });
    try {
      let seed = 7;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { carnival: 'carn-glass' } } as any);
      const s = new Set(Array.from({ length: 400 }, () => pull(10, 'carnival', rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id));
      expect([...s].sort()).toEqual(['carn-glass', 'carn-midnight', 'carn-thunder']);
    } finally { vi.useRealTimers(); }
  });
});

describe('Eclipse Masquerade (21 days), from 7 January', () => {
  it('opens as Abyss closes and ends on 28 January', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const at = (s: string) => Date.parse(s);
    const masq = BANNERS.find((x) => x.id === 'masquerade')!, abyss = BANNERS.find((x) => x.id === 'abyss')!;
    expect(bannerOpen(masq, at('2027-01-06T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(abyss, at('2027-01-06T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(masq, at('2027-01-07T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(abyss, at('2027-01-07T00:00:00+07:00'))).toBe(false);
    expect(bannerOpen(masq, at('2027-01-27T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(masq, at('2027-01-28T00:00:00+07:00'))).toBe(false);
  });
  it('gives the picked Mythical on a won 50/50', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2027-01-15T12:00:00+07:00'), toFake: ['Date'] });
    try {
      let seed = 11;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { masquerade: 'masq-mask' } } as any);
      const a = Array.from({ length: 300 }, () => pull(10, 'masquerade', rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost);
      expect(a.length).toBeGreaterThan(0);
      expect(a.every((r) => r.frame.id === 'masq-mask')).toBe(true);
    } finally { vi.useRealTimers(); }
  });
});

describe('The new Mafia and Luna banners: Sunkiss and Aether (Mafia cards), Ocean Friends and Blood Moon (Luna)', () => {
  const at = (s: string) => Date.parse(s);
  it('run 21 days each from Jakarta midnight: the first pair 17 December–7 January, the second 7–28 January', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const b = (id: string) => BANNERS.find((x) => x.id === id)!;
    for (const [first, second] of [['sunkiss', 'aether'], ['ocean', 'bloodmoon']]) {
      expect(b(first).track).toBeUndefined();
      expect(bannerOpen(b(first), at('2026-12-16T23:59:00+07:00'))).toBe(false);
      expect(bannerOpen(b(first), at('2026-12-17T00:00:00+07:00'))).toBe(true);
      expect(bannerOpen(b(first), at('2027-01-06T23:59:00+07:00'))).toBe(true);
      expect(bannerOpen(b(second), at('2027-01-06T23:59:00+07:00'))).toBe(false);
      expect(bannerOpen(b(first), at('2027-01-07T00:00:00+07:00'))).toBe(false);
      expect(bannerOpen(b(second), at('2027-01-07T00:00:00+07:00'))).toBe(true);
      expect(bannerOpen(b(second), at('2027-01-27T23:59:00+07:00'))).toBe(true);
      expect(bannerOpen(b(second), at('2027-01-28T00:00:00+07:00'))).toBe(false);
    }
  });
  it('are paid with the right shards', async () => {
    const { fateFor } = await import('./cosmetics');
    expect(fateFor('sunkiss')).toBe('moon');
    expect(fateFor('aether')).toBe('moon');
    expect(fateFor('ocean')).toBe('luna');
    expect(fateFor('bloodmoon')).toBe('luna');
  });
  const roll = (id: string, when: string, seed0: number, field: 'moonShards' | 'lunaShards') => {
    let seed = seed0;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    setPrefs({ [field]: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined, luckyAt: undefined, luckyDone: undefined } as any);
    return (async () => {
      const { vi } = await import('vitest');
      vi.useFakeTimers({ now: at(when), toFake: ['Date'] });
      try { return Array.from({ length: 400 }, () => pull(10, id as any, rng)!).flat(); } finally { vi.useRealTimers(); }
    })();
  };
  it('the card banners drop only cards, and a won 50/50 is their own Mythical', async () => {
    for (const [id, when, myth] of [['sunkiss', '2026-12-20T12:00:00+07:00', 'card-sunkiss'], ['aether', '2027-01-10T12:00:00+07:00', 'card-aether']]) {
      const got = await roll(id, when, 5, 'moonShards');
      expect(got.every((r) => slotOf(r.frame) === 'card')).toBe(true);
      const won = got.filter((r) => r.frame.rarity === 'mythical' && !r.lost);
      expect(won.length).toBeGreaterThan(0);
      expect(won.every((r) => r.frame.id === myth)).toBe(true);
    }
  });
  it('the Luna banners drop only Luna skins, and a won 50/50 is one of their two Mythicals', async () => {
    for (const [id, when, myths] of [['ocean', '2026-12-20T12:00:00+07:00', ['moth-seahorse', 'moth-whale']], ['bloodmoon', '2027-01-10T12:00:00+07:00', ['moth-vampire', 'moth-werewolf']]] as const) {
      const got = await roll(id, when, 9, 'lunaShards');
      expect(got.every((r) => slotOf(r.frame) === 'moth')).toBe(true);
      const won = new Set(got.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id));
      expect([...won].sort()).toEqual([...myths]);
    }
  });
  it('the standard Mafia and Luna banners never give the new skins, and the new Mythicals have their own shapes', async () => {
    const fresh = ['card-sunkiss', 'card-aether', 'card-poolside', 'card-chimes', 'moth-whale', 'moth-seahorse', 'moth-shrimp', 'moth-werewolf', 'moth-vampire', 'moth-coral'];
    const moon = await roll('moon', '2026-12-20T12:00:00+07:00', 13, 'moonShards');
    const luna = await roll('luna', '2027-01-10T12:00:00+07:00', 17, 'lunaShards');
    expect([...moon, ...luna].some((r) => fresh.includes(r.frame.id))).toBe(false);
    expect(itemById('moth-whale')?.moth?.shape).toBe('whale');
    expect(itemById('moth-seahorse')?.moth?.shape).toBe('seahorse');
    expect(itemById('moth-shrimp')?.moth?.shape).toBe('shrimp');
    expect(itemById('moth-werewolf')?.moth?.shape).toBe('werewolf');
    expect(itemById('moth-vampire')?.moth?.shape).toBe('vampire');
    expect(itemById('moth-coral')?.moth?.shape).toBe('jelly');
    expect(itemById('moth-crimsonmoon')?.moth?.shape).toBe('ghost');
    expect(itemById('moth-wolfsbane')?.moth?.shape).toBe('raven');
  });
});

describe('skins count from the day their banner opens', async () => {
  const { releasedAt, isReleased, collectibleFrames, FRAMES, isEventTier } = await import('./cosmetics');
  const at = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) - 7 * 3600_000;
  it('dates each skin by the first banner that brings it', () => {
    expect(releasedAt('card-sunkiss')).toBe(at(2026, 12, 17));
    expect(isReleased('card-sunkiss', at(2026, 12, 16))).toBe(false);
    expect(isReleased('card-sunkiss', at(2026, 12, 17))).toBe(true);
  });
  it('grows the collection with every banner and never counts event skins', () => {
    const n = (t: number) => collectibleFrames(t).length;
    expect(n(at(2026, 12, 16))).toBeLessThan(n(at(2026, 12, 17)));
    expect(n(at(2026, 12, 17))).toBeLessThan(n(at(2027, 1, 7)));
    expect(n(at(2030, 1, 1))).toBe(FRAMES.filter((f) => !isEventTier(f.rarity)).length);
    expect(collectibleFrames(at(2030, 1, 1)).some((f) => isEventTier(f.rarity))).toBe(false);
  });
});

describe('Frame banners from 28 January: Midnight Express, Witching Hour, Ribbon & Lace Encore (2 weeks); Love Letter, Rainy Window, Galaxy Rift Encore (21 days)', () => {
  const at = (s: string) => Date.parse(s);
  const rngOf = (s: number) => { let seed = s; return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); };
  it('open on schedule from Jakarta midnight, each slot chaining on', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const b = (id: string) => BANNERS.find((x) => x.id === id)!;
    const runs: [string, string, string, string][] = [
      ['express', 'fortnight', '2027-01-28', '2027-02-11'],
      ['witching', 'fortnight', '2027-02-11', '2027-02-25'],
      ['charm2', 'fortnight', '2027-02-25', '2027-03-11'],
      ['love', 'triweek', '2027-01-28', '2027-02-18'],
      ['rainy', 'triweek', '2027-02-18', '2027-03-11'],
      ['galaxy2', 'triweek', '2027-03-11', '2027-04-01'],
    ];
    for (const [id, track, start, end] of runs) {
      expect(b(id).track).toBe(track);
      expect(bannerOpen(b(id), at(`${start}T00:00:00+07:00`) - 60_000)).toBe(false);
      expect(bannerOpen(b(id), at(`${start}T00:00:00+07:00`))).toBe(true);
      expect(bannerOpen(b(id), at(`${end}T00:00:00+07:00`) - 60_000)).toBe(true);
      expect(bannerOpen(b(id), at(`${end}T00:00:00+07:00`))).toBe(false);
    }
    expect(b('charm2').encore && b('galaxy2').encore).toBe(true);
  });
  it('a 2-week banner gives any of its three Mythicals on a won 50/50', async () => {
    const cases: [string, string, string[]][] = [
      ['express', '2027-02-01', ['exp-clock', 'exp-loco', 'exp-ticket']],
      ['witching', '2027-02-15', ['witch-ball', 'witch-cauldron', 'witch-stone']],
      ['charm2', '2027-03-01', ['charm-kitten', 'charm-lace', 'charm-teddy']],
    ];
    for (const [id, day, myths] of cases) {
      vi.useFakeTimers({ now: at(`${day}T12:00:00+07:00`), toFake: ['Date'] });
      try {
        setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { [id]: myths[0] } } as any);
        const rng = rngOf(13);
        const all = Array.from({ length: 600 }, () => pull(10, id as any, rng)!).flat();
        expect(all.every((r) => slotOf(r.frame) === 'frame')).toBe(true);
        const won = new Set(all.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id));
        expect([...won].sort()).toEqual(myths);
      } finally { vi.useRealTimers(); }
    }
  });
  it('a 21-day banner gives the picked Mythical on a won 50/50, the new encore Mythical included', async () => {
    const cases: [string, string, string][] = [
      ['love', '2027-02-01', 'love-letter'],
      ['rainy', '2027-02-25', 'rain-umbrella'],
      ['galaxy2', '2027-03-15', 'galaxy-nova'],
    ];
    for (const [id, day, pick] of cases) {
      vi.useFakeTimers({ now: at(`${day}T12:00:00+07:00`), toFake: ['Date'] });
      try {
        setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { [id]: pick } } as any);
        const rng = rngOf(17);
        const a = Array.from({ length: 300 }, () => pull(10, id as any, rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost);
        expect(a.length).toBeGreaterThan(0);
        expect(a.every((r) => r.frame.id === pick)).toBe(true);
      } finally { vi.useRealTimers(); }
    }
  });
  it('the encores drop their new Legendaries, and none of the new skins drop on the standard banner', async () => {
    vi.useFakeTimers({ now: at('2027-03-08T12:00:00+07:00'), toFake: ['Date'] });
    try {
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: {} } as any);
      const rng = rngOf(23);
      const charm = Array.from({ length: 400 }, () => pull(10, 'charm2' as any, rng)!).flat();
      for (const id of ['charm-cherry', 'charm-polka', 'charm-daisy']) expect(charm.some((r) => r.frame.id === id)).toBe(true);
      setPrefs({ stdFates: 100000 } as any);
      const std = Array.from({ length: 300 }, () => pull(10, 'standard', rng)!).flat();
      expect(std.some((r) => /^(exp|witch|love|rain)-|^charm-(teddy|cherry|polka|daisy)$|^galaxy-(nova|asteroid|wormhole)$/.test(r.frame.id))).toBe(false);
    } finally { vi.useRealTimers(); }
    vi.useFakeTimers({ now: at('2027-03-20T12:00:00+07:00'), toFake: ['Date'] });
    try {
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { galaxy2: 'galaxy' } } as any);
      const rng = rngOf(29);
      const gal = Array.from({ length: 400 }, () => pull(10, 'galaxy2' as any, rng)!).flat();
      for (const id of ['galaxy-asteroid', 'galaxy-wormhole', 'eclipse']) expect(gal.some((r) => r.frame.id === id)).toBe(true);
    } finally { vi.useRealTimers(); }
  });
  it('old skins keep their release date; only the new encore skins date from the encore', async () => {
    const { releasedAt } = await import('./cosmetics');
    expect(releasedAt('charm-kitten')).toBe(0);
    expect(releasedAt('galaxy')).toBe(0);
    expect(releasedAt('charm-teddy')).toBe(at('2027-02-25T00:00:00+07:00'));
    expect(releasedAt('galaxy-nova')).toBe(at('2027-03-11T00:00:00+07:00'));
    expect(releasedAt('exp-loco')).toBe(at('2027-01-28T00:00:00+07:00'));
  });
});

describe('Sky Voyage and Dandelion Breeze: the Luna banners after Blood Moon', () => {
  const at = (s: string) => Date.parse(s);
  it('run 21 days each from Jakarta midnight: 22 February–15 March, then 15 March–5 April 2027', async () => {
    const { BANNERS, bannerOpen, fateFor, WISH_GAMES } = await import('./cosmetics');
    const b = (id: string) => BANNERS.find((x) => x.id === id)!;
    expect(bannerOpen(b('sky'), at('2027-02-21T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b('sky'), at('2027-02-22T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b('sky'), at('2027-03-14T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(b('dandelion'), at('2027-03-14T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b('sky'), at('2027-03-15T00:00:00+07:00'))).toBe(false);
    expect(bannerOpen(b('dandelion'), at('2027-03-15T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b('dandelion'), at('2027-04-04T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(b('dandelion'), at('2027-04-05T00:00:00+07:00'))).toBe(false);
    expect(fateFor('sky')).toBe('luna');
    expect(fateFor('dandelion')).toBe('luna');
    const dc = WISH_GAMES.find((g) => g.id === 'dc')!.banners;
    expect(dc).toContain('sky');
    expect(dc).toContain('dandelion');
  });
  it('each has two Mythicals, two Legendaries and four Epics, every one a new shape (no moth wings)', async () => {
    const { BANNERS } = await import('./cosmetics');
    const shapes = new Set<string>();
    for (const id of ['sky', 'dandelion']) {
      const f = BANNERS.find((x) => x.id === id)!.featured.map((k) => itemById(k)!);
      expect(f.map((x) => x.rarity)).toEqual(['mythical', 'mythical', 'legendary', 'legendary', 'epic', 'epic', 'epic', 'epic']);
      for (const x of f) { expect(x.moth?.shape).toBeTruthy(); shapes.add(x.moth!.shape!); }
    }
    expect([...shapes].sort()).toEqual(['balloon', 'bloom', 'cloud', 'dandelion', 'humming', 'kite', 'ladybug', 'pinwheel', 'tulip', 'zeppelin']);
  });
  it('a won 50/50 is one of the banner\'s own two Mythicals, and only Luna skins drop', async () => {
    const { pull } = await import('./cosmetics');
    for (const [id, when, myths] of [['sky', '2027-02-25T12:00:00+07:00', ['moth-balloon', 'moth-kite']], ['dandelion', '2027-03-20T12:00:00+07:00', ['moth-dandelion', 'moth-humming']]] as const) {
      let seed = 21;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ lunaShards: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, cloudUid: undefined, luckyAt: undefined, luckyDone: undefined } as any);
      const { vi } = await import('vitest');
      vi.useFakeTimers({ now: at(when), toFake: ['Date'] });
      let got;
      try { got = Array.from({ length: 400 }, () => pull(10, id as any, rng)!).flat(); } finally { vi.useRealTimers(); }
      expect(got.every((r) => slotOf(r.frame) === 'moth')).toBe(true);
      expect([...new Set(got.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id))].sort()).toEqual([...myths]);
    }
  });
});

describe('never more than 5 limited banners at once in 2027, even while Lantern Night and Ramadan Nights overlap', () => {
  it('counts every limited banner (any game) at every start and end', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const lim = BANNERS.filter((b) => b.endsAt);
    const from = Date.UTC(2026, 11, 31, 17);
    const points = [...new Set(lim.flatMap((b) => [b.startsAt ?? 0, b.endsAt!]))].filter((t) => t >= from);
    for (const t of points) {
      const open = lim.filter((b) => bannerOpen(b, t)).map((b) => b.id);
      expect(open.length, `${new Date(t).toISOString()} ${open.join(',')}`).toBeLessThanOrEqual(5);
    }
    // while both festivals run, the 2-week and 21-day tracks keep one banner each, back to back
    const mid = Date.UTC(2027, 1, 15, 5);
    expect(lim.filter((b) => bannerOpen(b, mid)).map((b) => b.id).sort()).toEqual(['lantern', 'love', 'ramadan', 'valentine', 'witching'].sort());
  });
});

describe('rarity order', () => {
  it('puts each event tier just above its wish tier, with Sovereign on top', () => {
    expect(RARITY_ORDER).toEqual(['common', 'rare', 'epic', 'special', 'legendary', 'eternal', 'mythical', 'celestial', 'sovereign']);
  });
});

describe('wish tabs', () => {
  it('drops the Standard profile banner when five or more are open', async () => {
    const { wishBanners } = await import('./cosmetics');
    const at = (s: string) => Date.parse(s);
    const busy = wishBanners('profile', at('2027-02-10T12:00:00+07:00'));
    expect(busy.length).toBeGreaterThanOrEqual(4);
    expect(busy).not.toContain('standard');
    const quiet = wishBanners('profile', at('2027-06-10T12:00:00+07:00'));
    if (quiet.length < 4) expect(quiet).toContain('standard');
  });
});

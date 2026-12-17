import { beforeEach, describe, expect, it } from 'vitest';

// a tiny in-memory localStorage so prefs work under node
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };

const { pull, itemById, slotOf } = await import('./cosmetics');
const { setPrefs } = await import('./prefs');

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

describe('Ribbon & Lace, a 2-week banner from 17 December', () => {
  const run = (target?: string) => {
    setPrefs({ fates: 100000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, bannerPity: {}, mythicTargets: target ? { charm: target } : {} } as any);
    let seed = 11;
    const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: 400 }, () => pull(10, 'charm', rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id);
  };
  it('runs 17 December to 1 January (Jakarta midnight) with no pick', async () => {
    const { BANNERS, bannerOpen, canPick } = await import('./cosmetics');
    const b = BANNERS.find((x) => x.id === 'charm')!;
    expect(b.track).toBe('fortnight');
    expect(canPick(b)).toBe(false);
    expect(bannerOpen(b, Date.parse('2026-12-16T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b, Date.parse('2026-12-17T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b, Date.parse('2026-12-31T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(b, Date.parse('2027-01-01T00:00:00+07:00'))).toBe(false);
  });
  it('an old pick is ignored: a won 50/50 gives either Mythical', () => {
    const won = new Set(run('charm-lace'));
    expect(won.has('charm-lace') && won.has('charm-kitten')).toBe(true);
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

describe('Starlit Observatory, the first 2-week banner', () => {
  it('is closed before 1 January and after 15 January (Jakarta midnight), open between', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const b = BANNERS.find((x) => x.id === 'observatory')!;
    expect(b.track).toBe('fortnight');
    expect(bannerOpen(b, Date.parse('2026-12-31T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(b, Date.parse('2027-01-01T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(b, Date.parse('2027-01-14T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(b, Date.parse('2027-01-15T00:00:00+07:00'))).toBe(false);
  });
  it('drops only frames; a won 50/50 is any of its three Mythicals; its skins stay on it', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2027-01-05T12:00:00+07:00'), toFake: ['Date'] });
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

describe('Abyss (21 days) and Swan Lake Garden (2 weeks), from 15 January', () => {
  it('open on schedule: Swan until 29 January, Abyss until 5 February', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const at = (s: string) => Date.parse(s);
    const swan = BANNERS.find((x) => x.id === 'swan')!, abyss = BANNERS.find((x) => x.id === 'abyss')!, obs = BANNERS.find((x) => x.id === 'observatory')!;
    expect(bannerOpen(swan, at('2027-01-14T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(obs, at('2027-01-14T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(swan, at('2027-01-15T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(abyss, at('2027-01-15T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(swan, at('2027-01-29T00:00:00+07:00'))).toBe(false);
    expect(bannerOpen(abyss, at('2027-02-04T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(abyss, at('2027-02-05T00:00:00+07:00'))).toBe(false);
  });
  it('Abyss gives the picked Mythical on a won 50/50; Swan gives any of its three', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2027-01-20T12:00:00+07:00'), toFake: ['Date'] });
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

describe('Neon Carnival (2 weeks), from 29 January', () => {
  it('opens as Swan Lake Garden closes and ends on 12 February', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const at = (s: string) => Date.parse(s);
    const carn = BANNERS.find((x) => x.id === 'carnival')!, swan = BANNERS.find((x) => x.id === 'swan')!;
    expect(bannerOpen(carn, at('2027-01-28T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(swan, at('2027-01-28T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(carn, at('2027-01-29T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(swan, at('2027-01-29T00:00:00+07:00'))).toBe(false);
    expect(bannerOpen(carn, at('2027-02-11T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(carn, at('2027-02-12T00:00:00+07:00'))).toBe(false);
  });
  it('a won 50/50 gives one of its three Mythicals at random', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2027-02-01T12:00:00+07:00'), toFake: ['Date'] });
    try {
      let seed = 7;
      const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      setPrefs({ fates: 1000000, owned: [], pity: 0, mythicPity: 0, mythicGuaranteed: false, mythicTargets: { carnival: 'carn-glass' } } as any);
      const s = new Set(Array.from({ length: 400 }, () => pull(10, 'carnival', rng)!).flat().filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id));
      expect([...s].sort()).toEqual(['carn-glass', 'carn-midnight', 'carn-thunder']);
    } finally { vi.useRealTimers(); }
  });
});

describe('Eclipse Masquerade (21 days), from 5 February', () => {
  it('opens as Abyss closes and ends on 26 February', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const at = (s: string) => Date.parse(s);
    const masq = BANNERS.find((x) => x.id === 'masquerade')!, abyss = BANNERS.find((x) => x.id === 'abyss')!;
    expect(bannerOpen(masq, at('2027-02-04T23:59:00+07:00'))).toBe(false);
    expect(bannerOpen(abyss, at('2027-02-04T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(masq, at('2027-02-05T00:00:00+07:00'))).toBe(true);
    expect(bannerOpen(abyss, at('2027-02-05T00:00:00+07:00'))).toBe(false);
    expect(bannerOpen(masq, at('2027-02-25T23:59:00+07:00'))).toBe(true);
    expect(bannerOpen(masq, at('2027-02-26T00:00:00+07:00'))).toBe(false);
  });
  it('gives the picked Mythical on a won 50/50', async () => {
    const { vi } = await import('vitest');
    vi.useFakeTimers({ now: Date.parse('2027-02-10T12:00:00+07:00'), toFake: ['Date'] });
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

describe('January 2027 limited banners: Sunkiss and Aether (Mafia cards), Ocean Friends and Blood Moon (Luna)', () => {
  const at = (s: string) => Date.parse(s);
  it('run 21 days each from Jakarta midnight: the first pair 1–22 January, the second 22 January–12 February', async () => {
    const { BANNERS, bannerOpen } = await import('./cosmetics');
    const b = (id: string) => BANNERS.find((x) => x.id === id)!;
    for (const [first, second] of [['sunkiss', 'aether'], ['ocean', 'bloodmoon']]) {
      expect(b(first).track).toBeUndefined();
      expect(bannerOpen(b(first), at('2026-12-31T23:59:00+07:00'))).toBe(false);
      expect(bannerOpen(b(first), at('2027-01-01T00:00:00+07:00'))).toBe(true);
      expect(bannerOpen(b(first), at('2027-01-21T23:59:00+07:00'))).toBe(true);
      expect(bannerOpen(b(second), at('2027-01-21T23:59:00+07:00'))).toBe(false);
      expect(bannerOpen(b(first), at('2027-01-22T00:00:00+07:00'))).toBe(false);
      expect(bannerOpen(b(second), at('2027-01-22T00:00:00+07:00'))).toBe(true);
      expect(bannerOpen(b(second), at('2027-02-11T23:59:00+07:00'))).toBe(true);
      expect(bannerOpen(b(second), at('2027-02-12T00:00:00+07:00'))).toBe(false);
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
    for (const [id, when, myth] of [['sunkiss', '2027-01-05T12:00:00+07:00', 'card-sunkiss'], ['aether', '2027-01-25T12:00:00+07:00', 'card-aether']]) {
      const got = await roll(id, when, 5, 'moonShards');
      expect(got.every((r) => slotOf(r.frame) === 'card')).toBe(true);
      const won = got.filter((r) => r.frame.rarity === 'mythical' && !r.lost);
      expect(won.length).toBeGreaterThan(0);
      expect(won.every((r) => r.frame.id === myth)).toBe(true);
    }
  });
  it('the Luna banners drop only Luna skins, and a won 50/50 is one of their two Mythicals', async () => {
    for (const [id, when, myths] of [['ocean', '2027-01-05T12:00:00+07:00', ['moth-seahorse', 'moth-whale']], ['bloodmoon', '2027-01-25T12:00:00+07:00', ['moth-vampire', 'moth-werewolf']]] as const) {
      const got = await roll(id, when, 9, 'lunaShards');
      expect(got.every((r) => slotOf(r.frame) === 'moth')).toBe(true);
      const won = new Set(got.filter((r) => r.frame.rarity === 'mythical' && !r.lost).map((r) => r.frame.id));
      expect([...won].sort()).toEqual([...myths]);
    }
  });
  it('the standard Mafia and Luna banners never give the new skins, and the new Mythicals have their own shapes', async () => {
    const fresh = ['card-sunkiss', 'card-aether', 'card-poolside', 'card-chimes', 'moth-whale', 'moth-seahorse', 'moth-shrimp', 'moth-werewolf', 'moth-vampire', 'moth-coral'];
    const moon = await roll('moon', '2027-01-05T12:00:00+07:00', 13, 'moonShards');
    const luna = await roll('luna', '2027-01-25T12:00:00+07:00', 17, 'lunaShards');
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
    expect(releasedAt('card-sunkiss')).toBe(at(2027, 1, 1));
    expect(isReleased('card-sunkiss', at(2026, 12, 31))).toBe(false);
    expect(isReleased('card-sunkiss', at(2027, 1, 1))).toBe(true);
  });
  it('grows the collection with every banner and never counts event skins', () => {
    const n = (t: number) => collectibleFrames(t).length;
    expect(n(at(2026, 12, 16))).toBeLessThan(n(at(2027, 1, 1)));
    expect(n(at(2027, 1, 1))).toBeLessThan(n(at(2027, 2, 5)));
    expect(n(at(2030, 1, 1))).toBe(FRAMES.filter((f) => !isEventTier(f.rarity)).length);
    expect(collectibleFrames(at(2030, 1, 1)).some((f) => isEventTier(f.rarity))).toBe(false);
  });
});

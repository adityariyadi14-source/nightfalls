/* Extra answers per category, folded into the lists by `withExtra` in data.ts. */
import { EXTRA_POP } from './data-extra-pop';
import { EXTRA_FAME } from './data-extra-fame';
import { EXTRA_WORLD } from './data-extra-world';

export const EXTRA: Record<string, string> = { ...EXTRA_POP, ...EXTRA_FAME, ...EXTRA_WORLD };

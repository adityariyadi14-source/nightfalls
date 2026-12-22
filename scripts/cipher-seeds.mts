/* Finds seeds whose first board is rich (45+ words and one of 6+ letters), for Night Cipher rooms: the server then
 * draws one board and never has to solve. Run: npx tsx scripts/cipher-seeds.mts > src/wordgrid/seeds.ts */
import { buildTrie, drawBoard, solve } from '../src/wordgrid/engine';
import { WORDS } from '../src/wordgrid/words';
const trie = buildTrie(WORDS.split('\n'));
const out: number[] = [];
let s = 0x51a7;
while (out.length < 400) {
  s = (Math.imul(s, 1103515245) + 12345) >>> 0;
  const w = solve(drawBoard(s), trie);
  if (w.length >= 60 && w[0].length >= 6) out.push(s);
}
console.log(`/* Seeds whose first board is rich (60+ words, one of 6+ letters), made by scripts/cipher-seeds.mts. */\nexport const SEEDS: number[] = [${out.join(',')}];`);

/* Spoken lines, voiced by ElevenLabs through the Worker.
 * The list is fixed on purpose: the Worker only ever speaks these lines, so nobody can use the key to
 * voice anything else, and each line is generated once, then served from the cache forever. */

export type Voice = 'narrator' | 'luna';
export interface Line { voice: Voice; id: string; en: string }

export const LINES = {
  // Mafia: the narrator
  reveal: { voice: 'narrator', id: 'Lihat kartumu baik-baik. Jangan tunjukkan pada siapa pun.', en: 'Look at your card carefully. Show it to no one.' },
  night: { voice: 'narrator', id: 'Malam tiba. Kota tertidur... dan seseorang di antara kalian tidak.', en: 'Night falls. The town sleeps... and one of you does not.' },
  morning_dead: { voice: 'narrator', id: 'Matahari terbit. Tapi tidak semua orang bangun pagi ini.', en: 'The sun rises. But not everyone wakes up this morning.' },
  morning_safe: { voice: 'narrator', id: 'Matahari terbit. Ajaibnya, semua orang selamat malam ini.', en: 'The sun rises. Somehow, everyone survived the night.' },
  discussion: { voice: 'narrator', id: 'Bicaralah. Siapa di antara kalian yang berbohong?', en: 'Talk. Which one of you is lying?' },
  voting: { voice: 'narrator', id: 'Waktunya memilih. Tunjuk orang yang kalian curigai.', en: 'Time to vote. Point at the one you suspect.' },
  trial: { voice: 'narrator', id: 'Terdakwa, kau punya waktu untuk membela diri.', en: 'Accused, you have a moment to defend yourself.' },
  executed: { voice: 'narrator', id: 'Keputusan sudah diambil. Tidak ada jalan kembali.', en: 'The town has decided. There is no going back.' },
  spared: { voice: 'narrator', id: 'Kota ragu. Tidak ada yang dihukum hari ini.', en: 'The town hesitates. Nobody is punished today.' },
  town_wins: { voice: 'narrator', id: 'Mafia telah tumbang. Kota akhirnya bisa tidur nyenyak.', en: 'The Mafia has fallen. The town can finally sleep in peace.' },
  mafia_wins: { voice: 'narrator', id: 'Kota telah jatuh. Mulai malam ini, Mafia yang berkuasa.', en: 'The town has fallen. From tonight, the Mafia rules.' },
  other_wins: { voice: 'narrator', id: 'Tak ada yang menyangka. Pemenangnya bukan kota, bukan juga Mafia.', en: 'Nobody saw it coming. Neither the town nor the Mafia won.' },
  // Deep Cover: Luna the moth
  luna_1: { voice: 'luna', id: 'Hmm, lumayan...', en: 'Hmm, not bad...' },
  luna_2: { voice: 'luna', id: 'Ayo, naik lagi!', en: 'Come on, higher!' },
  luna_3: { voice: 'luna', id: 'Wah, tinggi juga!', en: 'Whoa, that is high!' },
  luna_4: { voice: 'luna', id: 'Wiii! Aku terbang!', en: 'Wheee! I am flying!' },
  luna_5: { voice: 'luna', id: 'Luar biasa! Bulannya sudah dekat!', en: 'Amazing! The moon is so close!' },
  luna_secret: { voice: 'luna', id: 'Hah?! Itu jawaban rahasia!', en: 'What?! That is a secret answer!' },
  luna_miss: { voice: 'luna', id: 'Aduh... nggak ketemu.', en: 'Oh no... not in the files.' },
  luna_moon: { voice: 'luna', id: 'Aku sampai di bulan!', en: 'I made it to the moon!' }
} satisfies Record<string, Line>;

export type LineId = keyof typeof LINES;
export const isLineId = (x: string): x is LineId => Object.prototype.hasOwnProperty.call(LINES, x);

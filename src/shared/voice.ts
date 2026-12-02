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
  // Mafia: the tutorial video shown on the host's screen before the cards are dealt
  tut_1: { voice: 'narrator', id: 'Selamat datang di Nightfalls. Kota ini terlihat tenang... tapi di antara kalian, ada Mafia yang bersembunyi.', en: 'Welcome to Nightfalls. This town looks peaceful... but hidden among you is the Mafia.' },
  tut_2: { voice: 'narrator', id: 'Ada dua kubu. Warga kota ingin menangkap Mafia. Mafia ingin menguasai kota. Ada juga beberapa peran netral dengan tujuan sendiri.', en: 'There are two sides. The town wants to catch the Mafia. The Mafia wants to take the town. A few neutral roles play for themselves.' },
  tut_3: { voice: 'narrator', id: 'Sebentar lagi, kalian masing-masing dapat satu kartu peran. Lihat diam-diam, dan jangan tunjukkan pada siapa pun.', en: 'In a moment, each of you gets one role card. Look at it quietly, and show it to no one.' },
  tut_4: { voice: 'narrator', id: 'Saat malam tiba, kota tertidur. Mafia memilih satu korban. Dokter melindungi seseorang, dan Detektif menyelidiki satu orang.', en: 'When night falls, the town sleeps. The Mafia picks a victim. The Doctor protects someone, and the Detective investigates one person.' },
  tut_5: { voice: 'narrator', id: 'Di mode Task, kerjakan tugas kecil dulu untuk memakai kemampuanmu. Mulai malam kedua, kamu bisa dapat kartu jurus rahasia.', en: 'In Task mode, finish a quick task to use your power. From the second night, you may get a secret move card.' },
  tut_6: { voice: 'narrator', id: 'Pagi harinya, semua bangun. Narator mengumumkan siapa yang menjadi korban malam itu.', en: 'In the morning, everyone wakes up. The narrator announces who fell that night.' },
  tut_7: { voice: 'narrator', id: 'Lalu kalian berdiskusi. Siapa yang mencurigakan? Hati-hati... Mafia juga ikut bicara, dan mereka pandai berbohong.', en: 'Then you talk. Who seems suspicious? Careful... the Mafia talks too, and they lie well.' },
  tut_8: { voice: 'narrator', id: 'Waktunya voting. Orang dengan suara terbanyak dikeluarkan dari permainan, dan perannya terungkap.', en: 'Time to vote. The player with the most votes is out of the game, and their role is revealed.' },
  tut_9: { voice: 'narrator', id: 'Warga menang jika semua Mafia tertangkap. Mafia menang jika jumlah mereka sama dengan warga.', en: 'The town wins when every Mafia member is caught. The Mafia wins when they match the town in number.' },
  tut_10: { voice: 'narrator', id: 'Kalau kamu sudah tersingkir, tetap diam ya. Siap? Lihat kartumu... dan jangan percaya siapa pun.', en: 'If you are out, stay quiet. Ready? Look at your card... and trust no one.' },
  tut_town: { voice: 'narrator', id: 'Beberapa warga punya kemampuan khusus. Ini peran warga di permainan kali ini.', en: 'Some townsfolk have special powers. These are the town roles in this game.' },
  tut_mafia: { voice: 'narrator', id: 'Mafia juga punya anggota istimewa. Kenali mereka... sebelum terlambat.', en: 'The Mafia has special members too. Learn who they are... before it is too late.' },
  tut_neutral: { voice: 'narrator', id: 'Dan ini peran netral. Mereka tidak memihak siapa pun, dan punya cara menang sendiri.', en: 'And these are the neutral roles. They side with no one, and win in their own way.' },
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

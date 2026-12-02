/**
 * The Lamplight Files: six cases in the town of Nightfall. Someone keeps putting the town's lamps out,
 * and a man in a grey coat is always just out of sight. Each chapter fixes its own answer so the
 * story around it can be written by hand; the clues are generated (and proven unique) from a fixed seed.
 */
import { makeClues, rngOf, seedOf } from './engine';
import type { Difficulty, Named, Puzzle } from './engine';

export interface Chapter {
  id: string;
  n: number;
  title: Named;
  /** the clue style */
  style: Difficulty;
  intro: { en: string[]; id: string[] };
  outro: { en: string[]; id: string[] };
  suspects: string[];
  places: Named[];
  items: Named[];
  place: number[];
  item: number[];
  weapon: number;
  reward: { coins: number; std?: number };
}

const N = (en: string, id: string): Named => ({ en, id });

export const CHAPTERS: Chapter[] = [
  {
    id: 'ch1', n: 1, title: N('The Broken Lamp', 'Lampu yang Pecah'), style: 'normal',
    intro: {
      en: ['Nightfall, 11 p.m. Every lamp on Clock Tower Square has gone dark at once.', 'Under the tower lies old Pak Harun, the lamplighter, out cold. Beside him, the glass of his lantern is shattered. Someone hit him from behind.', 'Three people were still out tonight. Each was in one place and carried one thing. Whoever held the candlestick did it.'],
      id: ['Nightfall, pukul 11 malam. Semua lampu di Alun-alun Menara Jam padam bersamaan.', 'Di bawah menara, Pak Harun sang penyalang lampu tergeletak pingsan. Di sampingnya, kaca lenteranya pecah. Seseorang memukulnya dari belakang.', 'Tiga orang masih berkeliaran malam ini. Masing-masing berada di satu tempat dan membawa satu benda. Yang memegang kandil, dialah pelakunya.'],
    },
    outro: {
      en: ['Iris lowers her eyes. "I found him already on the ground," she says. "I picked up the candlestick to defend myself... and then I panicked."', '"There was a man. Grey coat. He walked away towards the harbour, slowly, like he owned the night."', 'Pak Harun wakes the next morning with a headache and one sentence: "The lamps were cut. Not broken. Cut."'],
      id: ['Iris menunduk. "Waktu aku datang, dia sudah tergeletak," katanya. "Aku ambil kandil itu untuk jaga diri... lalu aku panik."', '"Ada seorang pria. Mantel abu-abu. Dia berjalan ke arah pelabuhan, pelan-pelan, seolah malam ini miliknya."', 'Pak Harun siuman keesokan paginya dengan kepala pusing dan satu kalimat: "Kabel lampunya dipotong. Bukan rusak. Dipotong."'],
    },
    suspects: ['Vera', 'Marco', 'Iris'],
    places: [N('Bakery', 'Toko roti'), N('Library', 'Perpustakaan'), N('Clock tower', 'Menara jam')],
    items: [N('Rolling pin', 'Penggiling adonan'), N('Candlestick', 'Kandil'), N('Pruning shears', 'Gunting dahan')],
    place: [1, 0, 2], item: [2, 0, 1], weapon: 1, reward: { coins: 100 },
  },
  {
    id: 'ch2', n: 2, title: N('Ink on the Ledger', 'Tinta di Buku Kas'), style: 'normal',
    intro: {
      en: ['The town ledger has vanished from the post office: every payment Nightfall made this year, gone.', 'The lock was not forced. Whoever took it had the brass key ring that hangs behind the counter.', 'Three people passed through the post office today. Find who had the key ring.'],
      id: ['Buku kas kota hilang dari kantor pos: semua pembayaran Nightfall tahun ini, lenyap.', 'Kuncinya tidak dibobol. Siapa pun yang mengambilnya memegang gantungan kunci kuningan yang biasa tergantung di balik meja.', 'Tiga orang mampir ke kantor pos hari ini. Cari siapa yang memegang gantungan kunci itu.'],
    },
    outro: {
      en: ['Dodi the postman hands the ledger back with shaking hands. "He paid me to look away for ten minutes. That is all I did."', 'Three pages are torn out. On the stub of the last one, in neat ink: "Lamps: 400 coins, paid to G."', '"G.," Dodi whispers. "He never said his name. Just the coat."'],
      id: ['Dodi si tukang pos mengembalikan buku kas dengan tangan gemetar. "Dia membayarku supaya pura-pura tidak lihat sepuluh menit. Cuma itu."', 'Tiga halaman disobek. Di sisa halaman terakhir, dengan tinta rapi: "Lampu: 400 koin, dibayar ke G."', '"G.," bisik Dodi. "Dia tidak pernah sebut nama. Cuma mantelnya."'],
    },
    suspects: ['Marco', 'Dodi', 'Lena'],
    places: [N('Post office', 'Kantor pos'), N('Tailor shop', 'Toko jahit'), N('Harbor', 'Pelabuhan')],
    items: [N('Lantern', 'Lentera'), N('Ink pot', 'Botol tinta'), N('Key ring', 'Gantungan kunci')],
    place: [2, 0, 1], item: [0, 2, 1], weapon: 2, reward: { coins: 100 },
  },
  {
    id: 'ch3', n: 3, title: N('The Harbor Fire', 'Kebakaran di Pelabuhan'), style: 'hard',
    intro: {
      en: ['At midnight the old warehouse on the harbour goes up in flames. Inside were the town\'s spare lamp oil and every replacement bulb.', 'Someone lit it on purpose. A box of matches is missing from the lighthouse.', 'Four people were near the water. Each was in one place, each held one thing. The one with the matchbox is your arsonist.'],
      id: ['Tengah malam, gudang tua di pelabuhan terbakar. Di dalamnya ada cadangan minyak lampu kota dan semua bohlam pengganti.', 'Ada yang sengaja membakarnya. Sekotak korek api hilang dari mercusuar.', 'Empat orang ada di dekat air. Masing-masing di satu tempat, memegang satu benda. Yang memegang kotak korek, dialah pembakarnya.'],
    },
    outro: {
      en: ['Captain Rook does not deny it. "Half the town owes me money," he growls. "The man in grey paid in gold, up front. Burn the oil, he said, and the town stays dark."', '"Why dark?" you ask.', 'Rook shrugs. "People sign anything in the dark. He said that too."'],
      id: ['Kapten Rook tidak menyangkal. "Separuh kota berutang padaku," geramnya. "Pria bermantel abu-abu itu bayar emas, di muka. Bakar minyaknya, katanya, biar kota tetap gelap."', '"Kenapa harus gelap?" tanyamu.', 'Rook mengangkat bahu. "Orang mau menandatangani apa saja dalam gelap. Dia juga bilang begitu."'],
    },
    suspects: ['Dodi', 'Rook', 'Sari', 'Bram'],
    places: [N('Warehouse', 'Gudang'), N('Lighthouse', 'Mercusuar'), N('Fish market', 'Pasar ikan'), N('Tavern', 'Kedai')],
    items: [N('Oil can', 'Kaleng minyak'), N('Matchbox', 'Kotak korek'), N('Fishing net', 'Jala'), N('Lantern', 'Lentera')],
    place: [3, 0, 2, 1], item: [3, 1, 2, 0], weapon: 1, reward: { coins: 150 },
  },
  {
    id: 'ch4', n: 4, title: N('The Silent Bells', 'Lonceng yang Bisu'), style: 'hard',
    intro: {
      en: ['The chapel bells have rung the hours of Nightfall for a hundred years. Tonight they are silent. Tomorrow the town votes on a new mayor, and the bells were meant to call everyone in.', 'Up in the tower, the bell rope has been cut clean through. Someone climbed up there with a rope of their own to reach it.', 'Four people were around the chapel after dark. Who carried the rope?'],
      id: ['Lonceng kapel sudah menandai jam di Nightfall selama seratus tahun. Malam ini mereka bisu. Besok kota memilih wali kota baru, dan lonceng itu seharusnya memanggil semua warga.', 'Di atas menara, tali lonceng terputus rapi. Seseorang memanjat ke sana dengan tali miliknya sendiri.', 'Empat orang ada di sekitar kapel setelah gelap. Siapa yang membawa tali?'],
    },
    outro: {
      en: ['Bram, the old dock guard, sits on the chapel steps. "No bells, no crowd," he says. "No crowd, and only the people who were told will come to vote."', '"Told by whom?"', 'He takes a grey thread from his pocket, caught on the tower door. "He tore his coat on the way down. I kept it. Insurance."'],
      id: ['Bram, penjaga dermaga tua, duduk di tangga kapel. "Tidak ada lonceng, tidak ada keramaian," katanya. "Tidak ada keramaian, yang datang memilih cuma orang-orang yang sudah dikasih tahu."', '"Dikasih tahu siapa?"', 'Ia mengeluarkan seutas benang abu-abu dari sakunya, yang tersangkut di pintu menara. "Mantelnya robek waktu turun. Aku simpan. Buat jaga-jaga."'],
    },
    suspects: ['Iris', 'Tomas', 'Mira', 'Bram'],
    places: [N('Chapel', 'Kapel'), N('Bell tower', 'Menara lonceng'), N('Cemetery', 'Makam'), N('School', 'Sekolah')],
    items: [N('Rope', 'Tali'), N('Hymn book', 'Buku pujian'), N('Shovel', 'Sekop'), N('Bell clapper', 'Bandul lonceng')],
    place: [3, 0, 2, 1], item: [1, 3, 2, 0], weapon: 0, reward: { coins: 150 },
  },
  {
    id: 'ch5', n: 5, title: N('The Mayor\'s Gala', 'Pesta Wali Kota'), style: 'hard',
    intro: {
      en: ['Despite the silent bells, Mayor Wulan wins. At her victory gala she lifts a glass, sips, and collapses. She lives, barely. The wine was poisoned.', 'An empty poison vial is missing from the doctor\'s bag. Whoever held it, did it.', 'Five guests. Five rooms. Five things in their hands. And somewhere in the crowd, a grey coat.'],
      id: ['Meski lonceng bisu, Wali Kota Wulan menang. Di pesta kemenangannya ia mengangkat gelas, menyesap, lalu ambruk. Ia selamat, nyaris. Anggurnya diracun.', 'Sebotol racun hilang dari tas dokter. Siapa pun yang memegangnya, dialah pelakunya.', 'Lima tamu. Lima ruangan. Lima benda di tangan mereka. Dan di suatu tempat di keramaian itu, sebuah mantel abu-abu.'],
    },
    outro: {
      en: ['It is Lena, the tailor. She does not cry; she seems almost relieved.', '"I sewed that grey coat," she says. "For Gideon Grey, the mayor\'s own advisor. When I saw the ledger stub, I knew. He found out I knew. Poison her, he said, or my shop burns like the warehouse."', '"Where is he now?"', '"The old observatory. He keeps the master key to every lamp in Nightfall there."'],
      id: ['Pelakunya Lena, si penjahit. Ia tidak menangis; ia malah tampak lega.', '"Aku yang menjahit mantel abu-abu itu," katanya. "Untuk Gideon Grey, penasihat wali kota sendiri. Begitu lihat sobekan buku kas itu, aku langsung tahu. Dia tahu aku tahu. Racuni dia, katanya, atau tokoku dibakar seperti gudang itu."', '"Di mana dia sekarang?"', '"Di observatorium tua. Dia menyimpan kunci induk semua lampu Nightfall di sana."'],
    },
    suspects: ['Gideon', 'Vera', 'Rook', 'Mira', 'Lena'],
    places: [N('Ballroom', 'Ruang dansa'), N('Kitchen', 'Dapur'), N('Balcony', 'Balkon'), N('Library', 'Perpustakaan'), N('Wine cellar', 'Gudang anggur')],
    items: [N('Poison vial', 'Botol racun'), N('Wine glass', 'Gelas anggur'), N('Pocket watch', 'Jam saku'), N('Fan', 'Kipas'), N('Silver key', 'Kunci perak')],
    place: [3, 0, 2, 1, 4], item: [2, 1, 4, 3, 0], weapon: 0, reward: { coins: 200 },
  },
  {
    id: 'ch6', n: 6, title: N('Nightfall', 'Nightfall'), style: 'nightmare',
    intro: {
      en: ['The whole town goes dark at once. Every lamp, every window. Only the old observatory on the hill still glows.', 'Gideon Grey is not alone up there. Four others came tonight: some to stop him, some to help him. One of them carries a revolver.', 'This is it, detective. One night, one answer. Find the one holding the revolver before the lights go out for good.'],
      id: ['Seluruh kota padam bersamaan. Setiap lampu, setiap jendela. Hanya observatorium tua di atas bukit yang masih menyala.', 'Gideon Grey tidak sendirian di sana. Empat orang lain datang malam ini: ada yang ingin menghentikannya, ada yang membantunya. Salah satunya membawa revolver.', 'Inilah saatnya, detektif. Satu malam, satu jawaban. Temukan siapa yang memegang revolver sebelum lampu padam untuk selamanya.'],
    },
    outro: {
      en: ['Gideon Grey lowers the revolver. Without the lamps, he says, people would beg for his protection, sign his contracts, and hand him the town one dark street at a time.', 'He forgot that a detective works best in the dark.', 'Pak Harun climbs the clock tower at dawn and lights the first lamp. Then the next. By morning Nightfall is bright again, and a small brass plate appears on a door near the square:', '"Nightfall Detective Agency. New cases daily."'],
      id: ['Gideon Grey menurunkan revolvernya. Tanpa lampu, katanya, warga akan memohon perlindungannya, menandatangani kontraknya, dan menyerahkan kota padanya satu jalan gelap demi satu jalan gelap.', 'Ia lupa bahwa detektif justru bekerja paling baik dalam gelap.', 'Pak Harun memanjat menara jam saat fajar dan menyalakan lampu pertama. Lalu berikutnya. Menjelang pagi Nightfall kembali terang, dan sebuah papan kuningan kecil muncul di sebuah pintu dekat alun-alun:', '"Agensi Detektif Nightfall. Kasus baru setiap hari."'],
    },
    suspects: ['Gideon', 'Marco', 'Iris', 'Dodi', 'Sari'],
    places: [N('Observatory', 'Observatorium'), N('Clock tower', 'Menara jam'), N('Tunnels', 'Terowongan'), N('Harbor', 'Pelabuhan'), N('Town hall', 'Balai kota')],
    items: [N('Grey coat', 'Mantel abu-abu'), N('Master key', 'Kunci induk'), N('Revolver', 'Revolver'), N('Map', 'Peta'), N('Lantern', 'Lentera')],
    place: [0, 2, 1, 4, 3], item: [2, 3, 4, 1, 0], weapon: 2, reward: { coins: 300, std: 3 },
  },
];

const cache = new Map<string, Puzzle>();
export function chapterPuzzle(ch: Chapter): Puzzle {
  const hit = cache.get(ch.id);
  if (hit) return hit;
  const n = ch.suspects.length;
  const p: Puzzle = { suspects: ch.suspects, places: ch.places, items: ch.items, place: ch.place, item: ch.item, weapon: ch.weapon, clues: makeClues(n, ch.place, ch.item, ch.style, rngOf(seedOf(`lamplight:${ch.id}`))) };
  cache.set(ch.id, p);
  return p;
}

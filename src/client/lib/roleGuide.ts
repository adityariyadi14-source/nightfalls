import type { RoleId } from '../../engine';
import { currentLang } from './i18n';

/** A three-step "how to play" for each role: what to do at night, during the day, and how to win. */
type Line = [en: string, id: string];
interface Guide { night: Line; day: Line; win: Line }

const TOWN_WIN: Line = ['You win when every Mafia member is gone.', 'Kamu menang kalau semua Mafia sudah tersingkir.'];
const MAFIA_WIN: Line = ['You win when the Mafia equals or outnumbers everyone else.', 'Kamu menang kalau jumlah Mafia sama atau lebih banyak dari sisa pemain.'];
const MAFIA_DAY: Line = ['Act like a normal citizen. Defend your partners without being obvious, and push the town to vote out innocents.', 'Bersikaplah seperti warga biasa. Bela temanmu tanpa kelihatan, dan giring warga untuk mem-vote orang tak bersalah.'];
const TOWN_DAY: Line = ['Listen, ask questions and vote for whoever seems most suspicious.', 'Dengarkan, ajukan pertanyaan, lalu vote orang yang paling mencurigakan.'];

const NO_NIGHT: Line = ['You have no night power.', 'Kamu tidak punya kekuatan malam.'];

const GUIDES: Record<RoleId, Guide> = {
  serialkiller: {
    night: ['Kill one player every night. The Mafia cannot kill you at night. Every two kills earn a frenzy night with a second victim.', 'Bunuh satu pemain tiap malam. Mafia tidak bisa membunuhmu di malam hari. Setiap 2 pembunuhan memberimu satu malam amukan dengan korban kedua.'],
    day: ['Blend in and let Town and Mafia blame each other.', 'Berbaurlah dan biarkan Warga dan Mafia saling tuduh.'],
    win: ['You win if you are one of the last two players alive.', 'Kamu menang kalau termasuk dua orang terakhir yang hidup.']
  },
  janitor: {
    night: ["Every third night, scrub the scene: CLEAN the victim's role away, or PLANT evidence on an innocent. Sometimes you leave a stain.", 'Tiap tiga malam, gosok TKP: BERSIHKAN peran korban, atau TANAM BUKTI ke orang tak bersalah. Kadang ada noda tertinggal.'],
    day: MAFIA_DAY,
    win: MAFIA_WIN
  },
  framer: {
    night: ['Frame one player. If the Detective checks them tonight, they look Suspicious.', 'Jebak satu pemain. Kalau Detektif memeriksanya malam ini, dia terlihat Mencurigakan.'],
    day: ['Frame people who are getting close to the truth.', 'Jebak orang yang mulai mendekati kebenaran.'],
    win: MAFIA_WIN
  },
  grinch: {
    night: ['Steal one player’s presents: their power does nothing tonight. Not the same player two nights in a row.', 'Curi kado satu pemain: kekuatannya tidak jalan malam ini. Tidak boleh orang yang sama dua malam berturut-turut.'],
    day: ['Rob the Detective or the Doctor before they find you. Once per game you can steal Christmas from the whole town.', 'Rampok Detektif atau Dokter sebelum mereka menemukanmu. Sekali per game kamu bisa mencuri Natal dari seluruh kota.'],
    win: MAFIA_WIN
  },
  coroner: {
    night: ['Examine one body: you learn the true role and which side killed them, even a cleaned body.', 'Periksa satu mayat: kamu tahu peran aslinya dan pihak mana yang membunuhnya, termasuk mayat yang sudah dibersihkan.'],
    day: ['Use autopsies to expose lies about who was who.', 'Pakai hasil otopsi untuk membongkar kebohongan soal peran orang.'],
    win: TOWN_WIN
  },
  tracker: {
    night: ['Follow one player. At dawn you learn who they visited, or that they stayed home.', 'Ikuti satu pemain. Saat fajar kamu tahu siapa yang dia datangi, atau dia diam di rumah.'],
    day: ['Someone who visited last night’s victim is a prime suspect.', 'Orang yang mendatangi korban semalam adalah tersangka utama.'],
    win: TOWN_WIN
  },
  spy: {
    night: ['Listen to the Mafia’s chat. Names are hidden and some words are lost. Once per game, tune the wiretap to catch one Mafia name (7 in 10).', 'Dengarkan chat Mafia. Nama disamarkan dan sebagian kata hilang. Sekali per game, setel penyadap untuk menangkap satu nama Mafia (7 dari 10).'],
    day: ['Drop hints from what you overheard without exposing yourself.', 'Beri petunjuk dari yang kamu dengar tanpa membongkar dirimu.'],
    win: TOWN_WIN
  },
  executioner: {
    night: ['Once per game, swap your target for one of two others. Once per game, start a rumor: at dawn the town hears someone saw them sneaking out.', 'Sekali per game, tukar targetmu dengan salah satu dari dua pilihan. Sekali per game, sebar gosip: pagi harinya warga dengar ada yang melihat dia menyelinap keluar.'],
    day: ['You know your target. Convince the town they are guilty.', 'Kamu tahu targetmu. Yakinkan warga bahwa dia bersalah.'],
    win: ['You win if your target is voted out. If they die another way, you become a Jester.', 'Kamu menang kalau targetmu di-vote keluar. Kalau dia mati dengan cara lain, kamu jadi Badut.']
  },
  veteran: {
    night: ['Twice per game, go on alert: everyone who visits you dies, and you cannot be killed.', 'Dua kali per game, siaga: siapa pun yang mendatangimu mati, dan kamu tidak bisa dibunuh.'],
    day: ['Hint that you are dangerous, or keep quiet and set a trap.', 'Beri kode bahwa kamu berbahaya, atau diam dan pasang jebakan.'],
    win: TOWN_WIN
  },
  journalist: {
    night: ['Once per game, investigate one player. Their role is printed in the morning paper.', 'Sekali per game, selidiki satu pemain. Perannya dimuat di koran pagi.'],
    day: ['Pick your story well: you only get one.', 'Pilih beritamu baik-baik: kesempatanmu cuma sekali.'],
    win: TOWN_WIN
  },
  twin: {
    night: ['Once per game, guard your twin: if they are attacked tonight, you take the blow and they see who did it.', 'Sekali per game, jaga kembaranmu: kalau dia diserang malam ini, kamu yang menerima serangannya dan dia melihat pelakunya.'],
    day: ['You and your twin know you are both Town. Back each other up.', 'Kamu dan kembaranmu tahu kalian sama-sama Warga. Saling dukung.'],
    win: TOWN_WIN
  },
  security: {
    night: ['Watch one room on CCTV and arm its alarm: a raid there rings for the whole town and half the time the raiders flee. Once per game, play your tape for everyone at dawn. Every other night you can repair the network instead.', 'Pantau satu ruangan lewat CCTV dan pasang alarmnya: penyerbuan di sana terdengar seluruh kota dan separuh kemungkinan penyerangnya kabur. Sekali per game, putar rekamanmu untuk semua orang saat pagi. Selang semalam kamu bisa memperbaiki jaringan.'],
    day: ['Footage is strong evidence. Share it at the right time.', 'Rekaman adalah bukti kuat. Bagikan di saat yang tepat.'],
    win: TOWN_WIN
  },
  citizen: {
    night: ['You sleep. You may get a small task so nobody can tell you have no power. Just tap along.', 'Kamu tidur. Kadang ada tugas kecil supaya orang lain tidak tahu kamu tanpa kekuatan. Ikuti saja.'],
    day: ['Your voice and your vote are your weapons. Watch who changes their story.', 'Suara dan vote-mu adalah senjatamu. Perhatikan siapa yang ceritanya berubah-ubah.'],
    win: TOWN_WIN
  },
  detective: {
    night: ['Investigate one player, or stake out a house (normal) or a room (realistic) to see who comes and goes. Stakeouts can get you spotted.', 'Selidiki satu pemain, atau intai rumah (mode normal) atau ruangan (mode realistis) untuk melihat siapa yang datang. Mengintai bisa bikin kamu ketahuan.'],
    day: ['Share what you found carefully: if the Mafia learns you are the Detective, you are next.', 'Bagikan temuanmu dengan hati-hati: kalau Mafia tahu kamu Detektif, kamu target berikutnya.'],
    win: TOWN_WIN
  },
  doctor: {
    night: ['Protect one player. Once per game, try emergency surgery on someone who died last night: half the time they live, but a failure exposes you.', 'Lindungi satu pemain. Sekali per game, coba operasi darurat pada orang yang mati semalam: setengah kemungkinan dia hidup, tapi kalau gagal kamu ketahuan.'],
    day: ['Guess who the Mafia wants dead next. Protect the players who are helping the town most.', 'Tebak siapa yang ingin dibunuh Mafia berikutnya. Lindungi pemain yang paling membantu warga.'],
    win: TOWN_WIN
  },
  bodyguard: {
    night: ['Once per game, pick a player to guard for good. The first attack on them is blocked.', 'Sekali per game, pilih satu pemain untuk dijaga selamanya. Serangan pertama ke dia akan ditahan.'],
    day: ['Choose someone you trust and who matters: a confirmed Detective is a great pick.', 'Pilih orang yang kamu percaya dan penting: Detektif yang sudah terbukti adalah pilihan bagus.'],
    win: TOWN_WIN
  },
  sheriff: {
    night: ['You may shoot one player. Bullets are limited, and shooting an innocent can cost you your life. Or interrogate instead: the whole town sees their heart rate at dawn, and learns you are the Sheriff.', 'Kamu boleh menembak satu pemain. Pelurumu terbatas, dan menembak orang tak bersalah bisa membuatmu mati. Atau interogasi: seluruh warga melihat detak jantungnya saat pagi, dan jadi tahu kamu Sheriff.'],
    day: ['Only fire when you are sure. Use the day to build the case first.', 'Tembak hanya kalau yakin. Kumpulkan bukti dulu di siang hari.'],
    win: TOWN_WIN
  },
  mafia: {
    night: ['Wake with your partners, chat in the Mafia den and agree on one victim. Once per game, slip a threat under someone’s door: they cannot vote tomorrow and are too scared to talk at first.', 'Bangun bersama rekanmu, ngobrol di markas Mafia dan sepakati satu korban. Sekali per game, selipkan surat ancaman: besok dia tidak bisa vote dan awalnya terlalu takut bicara.'],
    day: MAFIA_DAY,
    win: MAFIA_WIN
  },
  godfather: {
    night: ['Your pick of victim beats the others. Once per game, seal a contract on someone: if the town votes them out, you get a reward the next night.', 'Pilihan korbanmu mengalahkan yang lain. Sekali per game, segel kontrak pada seseorang: kalau warga mem-vote dia keluar, kamu dapat hadiah malam berikutnya.'],
    day: ['The Detective sees you as Innocent, so you can afford to talk boldly.', 'Detektif melihatmu Tidak Bersalah, jadi kamu bisa bicara lebih berani.'],
    win: MAFIA_WIN
  },
  silencer: {
    night: ['From night 2, tape one player’s mouth: they cannot talk tomorrow. Then wait three nights to do it again.', 'Mulai malam 2, lakban mulut satu pemain: dia tidak bisa bicara besok. Lalu tunggu tiga malam untuk melakukannya lagi.'],
    day: ['Silence the loudest accuser at the right moment. You also vote on the Mafia victim.', 'Bungkam penuduh paling vokal di saat yang tepat. Kamu juga ikut memilih korban Mafia.'],
    win: MAFIA_WIN
  },
  jester: {
    night: ['Once per game, act guilty: a Detective checking you tonight sees you as suspicious.', 'Sekali per game, pura-pura bersalah: Detektif yang memeriksamu malam ini melihatmu mencurigakan.'],
    day: ['Look suspicious, but not too obviously. You want the town to vote you out.', 'Bertingkahlah mencurigakan, tapi jangan berlebihan. Kamu ingin warga mem-vote kamu keluar.'],
    win: ['You win if the town votes you out. One of your voters is cursed and dies the next night. Being killed at night is a loss.', 'Kamu menang kalau di-vote keluar oleh warga. Salah satu yang mem-vote kamu kena kutukan dan mati malam berikutnya. Mati di malam hari berarti kalah.']
  },
  survivor: {
    night: ['You can put on a bulletproof vest to survive one attack. Vests are limited.', 'Kamu bisa memakai rompi antipeluru untuk selamat dari satu serangan. Rompi terbatas.'],
    day: ['Stay out of trouble and side with whoever looks like winning.', 'Hindari masalah dan berpihaklah pada yang terlihat akan menang.'],
    win: ['You win if you are still alive at the end, whoever wins.', 'Kamu menang kalau masih hidup di akhir, siapa pun pemenangnya.']
  },
  cupid: {
    night: ['On night 1, choose two players to fall in love (you may pick yourself). If one dies, the other dies too.', 'Di malam 1, pilih dua pemain untuk jatuh cinta (boleh dirimu). Kalau satu mati, yang lain ikut mati.'],
    day: ['Keep the lovers alive, or use them to set a trap.', 'Jaga pasangan itu tetap hidup, atau jadikan mereka jebakan.'],
    win: TOWN_WIN
  },
  baker: {
    night: ['Give fresh bread to one player. Their vote counts double tomorrow.', 'Beri roti hangat ke satu pemain. Suaranya dihitung dua kali besok.'],
    day: ['Feed the people you trust so the town’s best voices weigh more.', 'Beri roti ke orang yang kamu percaya supaya suara terbaik warga lebih berbobot.'],
    win: TOWN_WIN
  },
  bomb: {
    night: ['You have no night action, but you are wired to blow.', 'Kamu tidak punya aksi malam, tapi tubuhmu dipasangi bom.'],
    day: ['If the Mafia kills you, one of them dies too. If the town votes you out, one of your voters dies.', 'Kalau Mafia membunuhmu, salah satu dari mereka ikut mati. Kalau kamu di-vote keluar, salah satu pemilihmu ikut mati.'],
    win: TOWN_WIN
  },
  mayor: {
    night: ['You have no night power.', 'Kamu tidak punya kekuatan malam.'],
    day: ['On odd days (1, 3, 5…) your vote counts twice. Use it to break close votes.', 'Di hari ganjil (1, 3, 5…) suaramu dihitung dua kali. Pakai untuk memecah vote yang ketat.'],
    win: TOWN_WIN
  },
  locksmith: {
    night: ['Lock one player: their power does nothing, and if they try it you learn their role. In realistic mode, pick a lock to seal a whole room against raids.', 'Kunci satu pemain: kekuatannya tidak berfungsi, dan kalau dia mencoba memakainya kamu tahu perannya. Di mode realistis, cungkil gembok untuk mengunci seluruh ruangan dari penggerebekan.'],
    day: ['Lock the people you suspect are Mafia to stop their kill.', 'Kunci orang yang kamu curigai Mafia untuk menggagalkan pembunuhan mereka.'],
    win: TOWN_WIN
  },
  lightkeeper: {
    night: ['Shine on one player each night. Every third night, aim the lighthouse to floodlight the town: no glitches, locks or hacks tonight and tomorrow. In realistic mode the beam also blinds a raid on one room.', 'Sorot satu pemain tiap malam. Tiap tiga malam, arahkan mercusuar untuk menyinari kota: tidak ada gangguan, kunci, atau retasan malam ini dan besok. Di mode realistis sinarnya juga membuat penggerebekan di satu ruangan gagal.'],
    day: ['If someone tried to tamper with your target, tell the town: it is a strong clue.', 'Kalau ada yang mencoba mengganggu targetmu, ceritakan ke warga: itu petunjuk kuat.'],
    win: TOWN_WIN
  },
  oracle: {
    night: ['Study one player night after night. Once per game, read the stars for a flash vision of an exact role (or how many Mafia hide in a room). It can lie, and you go blind for two nights.', 'Amati satu pemain malam demi malam. Sekali per game, baca bintang untuk penglihatan kilat peran persis (atau jumlah Mafia di satu ruangan). Bisa bohong, dan kamu buta dua malam.'],
    day: ['Stay on the same person to get the full picture. Switching starts over.', 'Tetap amati orang yang sama untuk gambaran lengkap. Ganti orang berarti mulai dari awal.'],
    win: TOWN_WIN
  },
  medium: {
    night: ['You can chat with the dead in the graveyard chat. Ask what they saw.', 'Kamu bisa ngobrol dengan arwah di chat kuburan. Tanyakan apa yang mereka lihat.'],
    day: ['Bring the ghosts’ clues to the living, without revealing yourself too early.', 'Bawa petunjuk dari arwah ke yang masih hidup, tanpa membuka identitasmu terlalu cepat.'],
    win: TOWN_WIN
  },
  witness: {
    night: ['If the Mafia kills you, you see who did it. Once per game, trust a bad feeling: if attacked that night, you slip away alive and see the attacker.', 'Kalau Mafia membunuhmu, kamu melihat pelakunya. Sekali per game, ikuti firasat: kalau malam itu diserang, kamu kabur hidup-hidup dan melihat penyerangnya.'],
    day: ['If you die, name your killer in your last words.', 'Kalau kamu mati, sebut nama pembunuhmu di pesan terakhir.'],
    win: TOWN_WIN
  },
  retributionist: {
    night: ['Once per game, take a dead player’s power. You keep it until you die.', 'Sekali per game, ambil kekuatan pemain yang sudah mati. Kekuatan itu milikmu sampai kamu mati.'],
    day: ['Wait for a strong role to fall (Detective, Doctor…) and carry on their work.', 'Tunggu peran kuat gugur (Detektif, Dokter…) lalu lanjutkan tugasnya.'],
    win: TOWN_WIN
  },
  hacker: {
    night: ['On nights 1, 3, 5… crack the breach puzzle, then upload BUFF (help the Mafia) or NERF (break the town). It works 3 times out of 4 and runs the next night.', 'Di malam 1, 3, 5… pecahkan teka-teki pembobolan, lalu unggah BUFF (bantu Mafia) atau NERF (rusak warga). Berhasil 3 dari 4 kali dan berjalan malam berikutnya.'],
    day: ['Pick BUFF when the Mafia needs a kill, NERF when the town’s power roles are getting close.', 'Pilih BUFF saat Mafia butuh korban, NERF saat peran kuat warga mulai mendekati kebenaran.'],
    win: MAFIA_WIN
  },

  shapeshifter: {
    night: ['Take another player’s shape: whoever investigates you tonight sees them instead.', 'Ambil wujud pemain lain: siapa pun yang menyelidikimu malam ini melihat orang itu.'],
    day: MAFIA_DAY,
    win: MAFIA_WIN
  },
  gambler: {
    night: ['Guess one player’s role. Right: a lucky charm that blocks one attack. Wrong: you lose tomorrow’s vote. Once per game, bet double: a right guess also steals their power for a night.', 'Tebak peran satu pemain. Benar: jimat yang menahan satu serangan. Salah: kamu kehilangan vote besok. Sekali per game, taruhan ganda: tebakan benar juga mencuri kekuatannya untuk semalam.'],
    day: ['Read people closely to make better bets.', 'Perhatikan orang baik-baik supaya taruhanmu makin tepat.'],
    win: ['You win if you are alive at the end with at least one correct guess.', 'Kamu menang kalau masih hidup di akhir dengan minimal satu tebakan benar.']
  }
};

export function roleGuide(role: RoleId) {
  const g = GUIDES[role];
  const i = currentLang() === 'id' ? 1 : 0;
  return { night: g.night[i], day: g.day[i], win: g.win[i] };
}

/** Game basics, in the current language. */
export function basics() {
  const id = currentLang() === 'id';
  return id
    ? [
        ['Kota ini disusupi Mafia', 'Setiap pemain dapat peran rahasia. Sebagian besar Warga. Beberapa Mafia, dan mereka saling kenal. Ada juga peran Netral dengan tujuan sendiri.'],
        ['Pagi pertama', 'Game dimulai pagi hari. Belum ada yang mati: kenalan, baca peranmu, dan perhatikan gerak-gerik orang.'],
        ['Malam', 'Semua tidur. Mafia memilih korban. Detektif, Dokter dan peran lain beraksi diam-diam.'],
        ['Siang', 'Warga tahu siapa yang mati, lalu berdiskusi dan saling menuduh. Lalu voting: yang paling banyak dipilih diadili dan bisa dieksekusi.'],
        ['Menang', 'Warga menang kalau semua Mafia tersingkir. Mafia menang kalau jumlahnya sama dengan sisa pemain.']
      ]
    : [
        ['A town with killers inside', 'Everyone gets a secret role. Most are Town. A few are Mafia, and they know each other. Some are Neutral with goals of their own.'],
        ['The first morning', 'The game starts in the morning. Nobody has died yet: meet everyone, read your role and watch how people act.'],
        ['Night', 'Everyone sleeps. The Mafia picks a victim. The Detective, Doctor and other roles act in secret.'],
        ['Day', 'The town learns who died, then discusses and accuses. Then a vote: the most-voted player goes on trial and may be executed.'],
        ['Winning', 'The Town wins when every Mafia member is gone. The Mafia wins when they equal everyone else.']
      ];
}

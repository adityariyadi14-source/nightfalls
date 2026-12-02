/* Alibi: the nights. Each is a short scene full of small, checkable details, a vague "place" line
 * (all the Culprit gets), and six questions with one right answer and three plausible wrong ones. */

export interface AlQ { q: string; a: string; wrong: [string, string, string] }
export interface AlStory { id: string; title: string; place: string; text: string; qs: AlQ[] }

export const STORIES: AlStory[] = [
  {
    id: 'villa', title: 'Pesta di Villa Puncak', place: 'Sebuah pesta di villa di daerah pegunungan.',
    text: 'Pukul sembilan malam, listrik villa di Puncak tiba-tiba padam. Tuan rumah, Pak Darma, sedang memotong kue tart cokelat berbentuk bulan sabit. Di ruang tengah, dua belas tamu terjebak dalam gelap, hanya diterangi tiga lilin aroma vanila di atas piano putih. Hujan turun deras dan seekor anjing golden retriever bernama Kopi menggonggong dari teras. Saat lampu menyala lagi sepuluh menit kemudian, kalung mutiara milik Bu Ratna hilang dari kotak beludru biru di rak buku.',
    qs: [
      { q: 'Jam berapa listrik padam?', a: 'Pukul sembilan malam', wrong: ['Pukul delapan malam', 'Pukul sepuluh malam', 'Tengah malam'] },
      { q: 'Kue apa yang sedang dipotong?', a: 'Tart cokelat berbentuk bulan sabit', wrong: ['Tart stroberi berbentuk hati', 'Bolu pandan bundar', 'Kue keju berbentuk bintang'] },
      { q: 'Ada berapa lilin di atas piano?', a: 'Tiga', wrong: ['Dua', 'Lima', 'Tujuh'] },
      { q: 'Siapa nama anjing di teras?', a: 'Kopi', wrong: ['Mocca', 'Coklat', 'Brownie'] },
      { q: 'Apa yang hilang?', a: 'Kalung mutiara', wrong: ['Cincin berlian', 'Jam tangan emas', 'Anting giok'] },
      { q: 'Di mana barang itu disimpan?', a: 'Kotak beludru biru di rak buku', wrong: ['Laci meja rias', 'Brankas di kamar tidur', 'Tas di atas sofa'] }
    ]
  },
  {
    id: 'kereta', title: 'Kereta Malam ke Surabaya', place: 'Sebuah perjalanan kereta malam antarkota.',
    text: 'Kereta Argo Senja berangkat dari Stasiun Gambir pukul 20.15. Di gerbong 4, seorang penumpang berjaket kuning membaca novel bersampul merah sambil makan kacang mete. Pramugari membawa troli berisi teh manis panas dan nasi goreng dalam kotak kertas. Sekitar Cirebon, kereta berhenti mendadak selama tujuh menit karena ada kambing di rel. Saat kereta jalan lagi, koper abu-abu berstiker Bali di rak atas sudah terbuka dan kamera di dalamnya hilang.',
    qs: [
      { q: 'Dari stasiun mana kereta berangkat?', a: 'Gambir', wrong: ['Pasar Senen', 'Jatinegara', 'Bandung'] },
      { q: 'Jam berapa keberangkatannya?', a: '20.15', wrong: ['19.45', '21.30', '20.50'] },
      { q: 'Apa warna jaket penumpang yang membaca?', a: 'Kuning', wrong: ['Hijau', 'Hitam', 'Merah'] },
      { q: 'Kenapa kereta berhenti mendadak?', a: 'Ada kambing di rel', wrong: ['Sinyal rusak', 'Ada penumpang sakit', 'Pohon tumbang'] },
      { q: 'Berapa lama kereta berhenti?', a: 'Tujuh menit', wrong: ['Tiga menit', 'Lima belas menit', 'Setengah jam'] },
      { q: 'Apa yang hilang dari koper?', a: 'Kamera', wrong: ['Laptop', 'Dompet', 'Paspor'] }
    ]
  },
  {
    id: 'kafe', title: 'Kafe di Jalan Braga', place: 'Sebuah kafe di pusat kota tua.',
    text: 'Malam Minggu, kafe kecil di Jalan Braga penuh. Barista bertato bunga matahari sedang membuat latte dengan gambar angsa. Seorang musisi memainkan ukulele dan menyanyikan lagu Payung Teduh di sudut dekat jendela bulat. Di meja nomor 7, sepasang kekasih berbagi seporsi pisang goreng keju. Pukul 22.40, lukisan kecil bergambar kucing oranye yang tergantung di dinding dekat kasir ternyata sudah lenyap, diganti selembar kartu bertuliskan "Terima kasih".',
    qs: [
      { q: 'Di jalan apa kafe itu?', a: 'Jalan Braga', wrong: ['Jalan Malioboro', 'Jalan Asia Afrika', 'Jalan Dago'] },
      { q: 'Tato apa yang dimiliki barista?', a: 'Bunga matahari', wrong: ['Mawar', 'Bulan sabit', 'Burung walet'] },
      { q: 'Gambar apa di latte?', a: 'Angsa', wrong: ['Hati', 'Daun', 'Beruang'] },
      { q: 'Alat musik apa yang dimainkan?', a: 'Ukulele', wrong: ['Gitar akustik', 'Biola', 'Harmonika'] },
      { q: 'Makanan apa di meja nomor 7?', a: 'Pisang goreng keju', wrong: ['Roti bakar cokelat', 'Kentang goreng', 'Croissant'] },
      { q: 'Apa yang ditinggalkan di tempat lukisan?', a: 'Kartu bertuliskan "Terima kasih"', wrong: ['Uang lima puluh ribu', 'Setangkai mawar', 'Foto polaroid'] }
    ]
  },
  {
    id: 'sekolah', title: 'Malam Pensi SMA', place: 'Malam pentas seni di sebuah sekolah.',
    text: 'Malam pentas seni SMA Harapan dimulai pukul tujuh. Panggung dihias balon ungu dan perak. Band "Senja Kala" membawakan tiga lagu, lalu grup tari saman dari kelas XI IPS 2 tampil dengan seragam hijau. Di belakang panggung, ketua OSIS menyimpan amplop berisi uang tiket di dalam kotak sepatu merah. Saat pengumuman pemenang lomba, ternyata kotak itu kosong. Satu-satunya yang tertinggal adalah jejak sepatu berlumpur dan bungkus permen mint.',
    qs: [
      { q: 'Pukul berapa pensi dimulai?', a: 'Pukul tujuh', wrong: ['Pukul enam', 'Pukul delapan', 'Pukul setengah tujuh'] },
      { q: 'Warna balon di panggung?', a: 'Ungu dan perak', wrong: ['Merah dan putih', 'Biru dan emas', 'Hijau dan kuning'] },
      { q: 'Apa nama band yang tampil?', a: 'Senja Kala', wrong: ['Fajar Biru', 'Langit Malam', 'Hujan Bulan'] },
      { q: 'Tarian apa yang dibawakan?', a: 'Tari saman', wrong: ['Tari piring', 'Tari kecak', 'Tari jaipong'] },
      { q: 'Di mana uang tiket disimpan?', a: 'Kotak sepatu merah', wrong: ['Tas ransel hitam', 'Laci meja guru', 'Kaleng biskuit'] },
      { q: 'Apa yang tertinggal?', a: 'Jejak sepatu berlumpur dan bungkus permen mint', wrong: ['Topi dan kacamata hitam', 'Sarung tangan dan senter', 'Payung dan jas hujan'] }
    ]
  },
  {
    id: 'museum', title: 'Museum Tutup Lebih Awal', place: 'Sebuah museum di malam hari.',
    text: 'Museum Kota tutup pukul lima sore, tapi malam itu ada acara khusus untuk 30 tamu undangan. Pemandu berbaju batik coklat menjelaskan topeng kayu dari Bali yang dipajang di lantai dua. Jam besar di lobi berdentang sembilan kali. Seorang tamu menjatuhkan gelas sirup markisa dan semua orang menoleh. Lima menit kemudian, alarm berbunyi: keris kecil berhulu gading di etalase kaca sudah hilang, padahal kacanya tidak pecah.',
    qs: [
      { q: 'Berapa tamu undangan malam itu?', a: '30', wrong: ['15', '50', '100'] },
      { q: 'Baju apa yang dipakai pemandu?', a: 'Batik coklat', wrong: ['Kemeja putih', 'Jas hitam', 'Kebaya merah'] },
      { q: 'Topeng dari mana yang dijelaskan?', a: 'Bali', wrong: ['Cirebon', 'Papua', 'Jepang'] },
      { q: 'Berapa kali jam berdentang?', a: 'Sembilan kali', wrong: ['Delapan kali', 'Sepuluh kali', 'Dua belas kali'] },
      { q: 'Minuman apa yang tumpah?', a: 'Sirup markisa', wrong: ['Kopi hitam', 'Teh hijau', 'Jus jeruk'] },
      { q: 'Apa yang hilang?', a: 'Keris kecil berhulu gading', wrong: ['Topeng kayu', 'Mahkota perak', 'Lukisan kuda'] }
    ]
  },
  {
    id: 'kos', title: 'Kos-kosan Bu Yati', place: 'Sebuah rumah kos mahasiswa.',
    text: 'Di kos Bu Yati ada enam kamar. Malam Jumat itu, anak kamar 3 sedang begadang mengerjakan skripsi sambil minum kopi sachet. Kamar 5 menonton drama Korea dengan volume keras. Pukul sebelas, Bu Yati datang membawa semangkuk kolak pisang untuk semua. Di dapur bersama, kulkas yang biasanya penuh ternyata kosong, kecuali sebotol kecap dan dua butir telur. Yang hilang adalah kue ulang tahun berlapis keju milik anak kamar 1.',
    qs: [
      { q: 'Ada berapa kamar di kos itu?', a: 'Enam', wrong: ['Empat', 'Delapan', 'Sepuluh'] },
      { q: 'Kamar berapa yang mengerjakan skripsi?', a: 'Kamar 3', wrong: ['Kamar 1', 'Kamar 5', 'Kamar 6'] },
      { q: 'Apa yang ditonton kamar 5?', a: 'Drama Korea', wrong: ['Sepak bola', 'Film horor', 'Anime'] },
      { q: 'Apa yang dibawa Bu Yati?', a: 'Kolak pisang', wrong: ['Martabak manis', 'Bubur kacang hijau', 'Gorengan'] },
      { q: 'Apa yang tersisa di kulkas?', a: 'Sebotol kecap dan dua butir telur', wrong: ['Air mineral dan susu', 'Sambal dan mentega', 'Es batu dan sayur'] },
      { q: 'Apa yang hilang?', a: 'Kue ulang tahun berlapis keju', wrong: ['Pizza besar', 'Es krim cokelat', 'Rendang buatan ibu'] }
    ]
  },
  {
    id: 'pantai', title: 'Malam di Pantai Kuta', place: 'Sebuah malam di tepi pantai.',
    text: 'Matahari terbenam pukul 18.20 di Kuta. Sekelompok teman membuat api unggun dan memanggang jagung manis. Seorang turis Australia bertopi jerami bermain gitar. Ombak sedang tinggi dan bendera merah dipasang di pos penjaga. Ketika bulan purnama naik, salah satu dari mereka sadar sandal kulitnya hilang, dan di pasir tertinggal jejak kaki menuju ke arah warung yang menjual kelapa muda.',
    qs: [
      { q: 'Jam berapa matahari terbenam?', a: '18.20', wrong: ['17.45', '18.50', '19.10'] },
      { q: 'Apa yang dipanggang?', a: 'Jagung manis', wrong: ['Ikan bakar', 'Sate ayam', 'Sosis'] },
      { q: 'Turis itu dari negara mana?', a: 'Australia', wrong: ['Belanda', 'Jepang', 'Amerika'] },
      { q: 'Topi apa yang dipakai turis itu?', a: 'Topi jerami', wrong: ['Topi koboi', 'Topi kupluk', 'Topi baseball'] },
      { q: 'Bendera apa di pos penjaga?', a: 'Merah', wrong: ['Kuning', 'Hijau', 'Hitam'] },
      { q: 'Jejak kaki menuju ke mana?', a: 'Warung kelapa muda', wrong: ['Parkiran motor', 'Hotel', 'Ke laut'] }
    ]
  },
  {
    id: 'kantor', title: 'Lembur di Lantai 17', place: 'Sebuah kantor di gedung tinggi.',
    text: 'Hanya empat orang yang lembur di lantai 17 malam itu. Manajer berkacamata tebal memesan empat porsi mie ayam lewat ojek online. Printer di pojok macet dan kertasnya tersangkut. Hujan petir membuat lampu berkedip dua kali. Pukul 21.30, satpam naik karena alarm pintu darurat berbunyi. Di meja direktur, flashdisk berwarna oranye berisi data proyek "Rajawali" sudah tidak ada.',
    qs: [
      { q: 'Berapa orang yang lembur?', a: 'Empat', wrong: ['Dua', 'Enam', 'Sembilan'] },
      { q: 'Di lantai berapa?', a: 'Lantai 17', wrong: ['Lantai 7', 'Lantai 12', 'Lantai 21'] },
      { q: 'Makanan apa yang dipesan?', a: 'Mie ayam', wrong: ['Nasi padang', 'Pizza', 'Sate'] },
      { q: 'Berapa kali lampu berkedip?', a: 'Dua kali', wrong: ['Sekali', 'Tiga kali', 'Lima kali'] },
      { q: 'Kenapa satpam naik?', a: 'Alarm pintu darurat berbunyi', wrong: ['Ada telepon masuk', 'Lift macet', 'Tercium bau terbakar'] },
      { q: 'Apa nama proyek di flashdisk?', a: 'Rajawali', wrong: ['Garuda', 'Merpati', 'Elang'] }
    ]
  },
  {
    id: 'pasarmalam', title: 'Pasar Malam Alun-alun', place: 'Pasar malam di alun-alun kota.',
    text: 'Pasar malam di alun-alun ramai sejak magrib. Bianglala berlampu biru berputar pelan, dan tukang arum manis berwarna pink berteriak menawarkan dagangannya. Seorang anak memenangkan boneka beruang putih di permainan lempar gelang. Penjual sate kelinci kehabisan tusuk sate pukul delapan. Di stan tembak-tembakan, kotak uang dari kaleng biskuit Khong Guan hilang saat pemiliknya sedang membeli es teh.',
    qs: [
      { q: 'Warna lampu bianglala?', a: 'Biru', wrong: ['Merah', 'Hijau', 'Kuning'] },
      { q: 'Warna arum manis?', a: 'Pink', wrong: ['Biru', 'Putih', 'Kuning'] },
      { q: 'Boneka apa yang dimenangkan anak itu?', a: 'Beruang putih', wrong: ['Kelinci pink', 'Panda', 'Kucing oranye'] },
      { q: 'Penjual apa yang kehabisan tusuk sate?', a: 'Sate kelinci', wrong: ['Sate ayam', 'Sate kambing', 'Sate taichan'] },
      { q: 'Kotak uang terbuat dari apa?', a: 'Kaleng biskuit', wrong: ['Kardus mi instan', 'Toples plastik', 'Dompet kulit'] },
      { q: 'Pemiliknya sedang apa saat itu?', a: 'Membeli es teh', wrong: ['Ke toilet', 'Menelepon', 'Merokok'] }
    ]
  },
  {
    id: 'nikahan', title: 'Resepsi di Gedung Serbaguna', place: 'Sebuah resepsi pernikahan.',
    text: 'Resepsi Rina dan Bayu digelar di gedung serbaguna dengan tema hutan: dekorasi daun monstera dan lampu gantung rotan. Pengantin wanita memakai kebaya hijau zamrud. Ada stand kambing guling dan dessert table berisi macaron. MC meminta semua tamu berfoto pada pukul 20.00. Setelah sesi foto, kotak amplop berbentuk rumah-rumahan kayu di dekat buku tamu hilang, dan sebuah sepatu hak tinggi tertinggal di tangga darurat.',
    qs: [
      { q: 'Apa tema dekorasinya?', a: 'Hutan', wrong: ['Laut', 'Klasik Jawa', 'Musim dingin'] },
      { q: 'Warna kebaya pengantin?', a: 'Hijau zamrud', wrong: ['Putih gading', 'Merah marun', 'Biru safir'] },
      { q: 'Makanan apa di salah satu stand?', a: 'Kambing guling', wrong: ['Sushi', 'Bakso', 'Dimsum'] },
      { q: 'Apa yang ada di dessert table?', a: 'Macaron', wrong: ['Cupcake', 'Puding', 'Donat'] },
      { q: 'Bentuk kotak amplopnya?', a: 'Rumah-rumahan kayu', wrong: ['Sangkar burung', 'Koper kecil', 'Kotak kado emas'] },
      { q: 'Apa yang tertinggal di tangga darurat?', a: 'Sepatu hak tinggi', wrong: ['Tas tangan', 'Jas pria', 'Kipas tangan'] }
    ]
  },
  {
    id: 'gunung', title: 'Pendakian Gunung Merbabu', place: 'Sebuah perkemahan di gunung.',
    text: 'Lima pendaki berkemah di pos tiga Merbabu. Mereka memasak mi instan dengan kompor portabel dan minum jahe hangat. Suhu turun sampai lima derajat. Salah satu pendaki, Dimas, membawa ukulele dan senter kepala berwarna hijau. Pukul satu dini hari terdengar suara ranting patah di dekat tenda oranye. Pagi harinya, carrier milik Dimas terbuka dan bekal cokelat batangan serta peta jalur hilang.',
    qs: [
      { q: 'Berapa pendaki yang berkemah?', a: 'Lima', wrong: ['Tiga', 'Tujuh', 'Sepuluh'] },
      { q: 'Di pos berapa mereka berkemah?', a: 'Pos tiga', wrong: ['Pos satu', 'Pos dua', 'Pos lima'] },
      { q: 'Minuman apa yang mereka minum?', a: 'Jahe hangat', wrong: ['Kopi hitam', 'Teh manis', 'Cokelat panas'] },
      { q: 'Suhu turun sampai berapa?', a: 'Lima derajat', wrong: ['Nol derajat', 'Sepuluh derajat', 'Minus dua derajat'] },
      { q: 'Warna senter kepala Dimas?', a: 'Hijau', wrong: ['Merah', 'Biru', 'Kuning'] },
      { q: 'Apa yang hilang dari carrier?', a: 'Cokelat batangan dan peta jalur', wrong: ['Kamera dan dompet', 'Jaket dan sarung tangan', 'Kompor dan gas'] }
    ]
  },
  {
    id: 'rumahsakit', title: 'Jaga Malam Rumah Sakit', place: 'Sebuah rumah sakit pada malam hari.',
    text: 'Suster Lina berjaga di bangsal anak lantai tiga. Ada delapan pasien yang tidur, dan satu anak terus memeluk boneka dinosaurus hijau. Mesin kopi di ruang perawat rusak, jadi para perawat minum teh celup. Pukul dua dini hari, lampu koridor berkedip dan lift berhenti di lantai tiga tanpa ada yang keluar. Paginya, stetoskop berwarna ungu milik dokter Andre hilang dari gantungan di balik pintu.',
    qs: [
      { q: 'Di lantai berapa bangsal anak?', a: 'Lantai tiga', wrong: ['Lantai satu', 'Lantai dua', 'Lantai lima'] },
      { q: 'Ada berapa pasien yang tidur?', a: 'Delapan', wrong: ['Lima', 'Sepuluh', 'Dua belas'] },
      { q: 'Boneka apa yang dipeluk anak itu?', a: 'Dinosaurus hijau', wrong: ['Kelinci putih', 'Gajah biru', 'Beruang cokelat'] },
      { q: 'Kenapa perawat minum teh celup?', a: 'Mesin kopi rusak', wrong: ['Kopi habis', 'Tidak boleh minum kopi', 'Teh lebih murah'] },
      { q: 'Jam berapa lampu koridor berkedip?', a: 'Pukul dua dini hari', wrong: ['Tengah malam', 'Pukul empat pagi', 'Pukul sebelas malam'] },
      { q: 'Apa warna stetoskop yang hilang?', a: 'Ungu', wrong: ['Hitam', 'Merah', 'Biru tua'] }
    ]
  },
  {
    id: 'konser', title: 'Konser di Lapangan', place: 'Sebuah konser musik di luar ruangan.',
    text: 'Konser amal di lapangan GOR dihadiri sekitar dua ribu penonton. Panggung utama bertema luar angkasa dengan layar LED raksasa. Penyanyi pembuka memakai jaket kulit perak dan membawakan lagu tentang hujan. Di tengah lagu ketiga, hujan gerimis turun dan penonton mengangkat ponsel dengan lampu senter menyala. Di area backstage, gitar listrik biru milik gitaris utama hilang dari standnya, dan pintu tenda belakang ditemukan sobek.',
    qs: [
      { q: 'Berapa kira-kira penontonnya?', a: 'Dua ribu', wrong: ['Lima ratus', 'Sepuluh ribu', 'Dua ratus'] },
      { q: 'Apa tema panggungnya?', a: 'Luar angkasa', wrong: ['Bawah laut', 'Hutan tropis', 'Kota tua'] },
      { q: 'Jaket apa yang dipakai penyanyi pembuka?', a: 'Jaket kulit perak', wrong: ['Jaket denim', 'Jas merah', 'Hoodie hitam'] },
      { q: 'Kapan gerimis turun?', a: 'Di tengah lagu ketiga', wrong: ['Sebelum konser', 'Di lagu pertama', 'Saat penutupan'] },
      { q: 'Apa yang hilang?', a: 'Gitar listrik biru', wrong: ['Mikrofon emas', 'Drum stik', 'Laptop DJ'] },
      { q: 'Apa yang ditemukan sobek?', a: 'Pintu tenda belakang', wrong: ['Spanduk depan', 'Kursi VIP', 'Tirai panggung'] }
    ]
  },
  {
    id: 'restoran', title: 'Makan Malam di Restoran Seafood', place: 'Sebuah restoran di tepi laut.',
    text: 'Keluarga Hartono merayakan ulang tahun nenek ke-80 di restoran seafood di Ancol. Mereka memesan kepiting saus padang, cumi goreng tepung, dan es kelapa. Di akuarium besar ada lobster dengan karet merah di capitnya. Pelayan bernama Joko menumpahkan saus sambal ke taplak putih. Ketika tagihan datang, dompet kulit coklat milik Om Hendra yang ditaruh di kursi kosong sudah tidak ada, dan pintu menuju dermaga terbuka.',
    qs: [
      { q: 'Ulang tahun ke berapa nenek?', a: 'Ke-80', wrong: ['Ke-70', 'Ke-75', 'Ke-90'] },
      { q: 'Di mana restorannya?', a: 'Ancol', wrong: ['Jimbaran', 'Pantai Losari', 'Muara Karang'] },
      { q: 'Apa yang ada di akuarium?', a: 'Lobster dengan karet merah di capit', wrong: ['Ikan kerapu besar', 'Kepiting biru', 'Udang galah'] },
      { q: 'Siapa nama pelayannya?', a: 'Joko', wrong: ['Budi', 'Asep', 'Rudi'] },
      { q: 'Apa yang tumpah?', a: 'Saus sambal', wrong: ['Es kelapa', 'Kecap manis', 'Sup kepiting'] },
      { q: 'Pintu mana yang terbuka?', a: 'Pintu menuju dermaga', wrong: ['Pintu dapur', 'Pintu toilet', 'Pintu parkir'] }
    ]
  },
  {
    id: 'perpus', title: 'Perpustakaan Kampus', place: 'Sebuah perpustakaan kampus di malam hari.',
    text: 'Perpustakaan kampus buka sampai pukul sepuluh malam selama minggu ujian. Di lantai dua, sekitar dua puluh mahasiswa belajar dalam diam. Pustakawan berambut putih sedang menyampul buku dengan plastik bening. AC di ruang baca terlalu dingin sehingga banyak yang memakai jaket. Pukul 21.45, sebuah buku langka tentang sejarah Majapahit bersampul hijau tua hilang dari lemari kaca terkunci, dan kuncinya ditemukan di pot tanaman lidah mertua.',
    qs: [
      { q: 'Perpustakaan buka sampai jam berapa?', a: 'Pukul sepuluh malam', wrong: ['Pukul delapan malam', 'Pukul sembilan malam', 'Tengah malam'] },
      { q: 'Kira-kira berapa mahasiswa di lantai dua?', a: 'Dua puluh', wrong: ['Lima', 'Lima puluh', 'Seratus'] },
      { q: 'Apa yang sedang dilakukan pustakawan?', a: 'Menyampul buku dengan plastik', wrong: ['Menyusun rak', 'Menulis katalog', 'Membaca koran'] },
      { q: 'Kenapa banyak yang memakai jaket?', a: 'AC terlalu dingin', wrong: ['Hujan di luar', 'Aturan perpustakaan', 'Jendela terbuka'] },
      { q: 'Buku apa yang hilang?', a: 'Sejarah Majapahit bersampul hijau tua', wrong: ['Kamus bahasa Belanda', 'Atlas dunia kuno', 'Kitab puisi Chairil Anwar'] },
      { q: 'Di mana kuncinya ditemukan?', a: 'Pot tanaman lidah mertua', wrong: ['Laci pustakawan', 'Tempat sampah', 'Saku jaket'] }
    ]
  },
  {
    id: 'mudik', title: 'Rest Area Saat Mudik', place: 'Sebuah rest area di jalan tol saat musim mudik.',
    text: 'Rest area KM 57 penuh mobil pemudik. Keluarga Santoso turun dari minibus putih untuk makan bakso dan salat isya. Antrean toilet mengular sampai ke minimarket. Seorang badut berkostum Doraemon membagikan balon kepada anak-anak. Saat mereka kembali, kaca belakang minibus sudah terbuka sedikit, dan parsel berisi kue nastar serta sirup markisa untuk nenek hilang dari bagasi.',
    qs: [
      { q: 'Di KM berapa rest area itu?', a: 'KM 57', wrong: ['KM 19', 'KM 88', 'KM 102'] },
      { q: 'Kendaraan keluarga Santoso?', a: 'Minibus putih', wrong: ['Sedan hitam', 'Mobil merah', 'Motor'] },
      { q: 'Apa yang mereka makan?', a: 'Bakso', wrong: ['Soto', 'Nasi goreng', 'Mi ayam'] },
      { q: 'Kostum apa yang dipakai badut?', a: 'Doraemon', wrong: ['Spongebob', 'Pikachu', 'Upin'] },
      { q: 'Bagian mobil mana yang terbuka?', a: 'Kaca belakang', wrong: ['Pintu sopir', 'Kap mesin', 'Atap'] },
      { q: 'Apa isi parsel yang hilang?', a: 'Kue nastar dan sirup markisa', wrong: ['Kain batik dan sarung', 'Kurma dan susu', 'Kopi dan teh'] }
    ]
  }
];

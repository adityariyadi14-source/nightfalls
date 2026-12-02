/** Things that are fun to draw and fair to guess. */
export const SK_WORDS_ID = [
  'kucing', 'anjing', 'gajah', 'jerapah', 'ular', 'ikan', 'burung', 'kupu-kupu', 'laba-laba', 'kura-kura', 'buaya', 'singa', 'kelinci', 'ayam', 'bebek', 'monyet', 'gurita', 'hiu', 'semut', 'sapi',
  'rumah', 'mobil', 'sepeda', 'pesawat', 'kapal', 'kereta', 'roket', 'helikopter', 'motor', 'bus', 'payung', 'kacamata', 'topi', 'sepatu', 'baju', 'jam tangan', 'kunci', 'gembok', 'lampu', 'lilin',
  'gitar', 'piano', 'drum', 'kamera', 'televisi', 'laptop', 'handphone', 'kursi', 'meja', 'kasur', 'pintu', 'jendela', 'tangga', 'gunting', 'pensil', 'buku', 'gelas', 'piring', 'sendok', 'garpu',
  'pisang', 'apel', 'semangka', 'nanas', 'wortel', 'jagung', 'nasi goreng', 'sate', 'bakso', 'martabak', 'es krim', 'kue ulang tahun', 'pizza', 'burger', 'kopi', 'telur', 'roti', 'donat', 'permen', 'cokelat',
  'matahari', 'bulan', 'bintang', 'pelangi', 'awan', 'hujan', 'petir', 'gunung', 'pantai', 'pohon', 'bunga', 'kaktus', 'pulau', 'gunung berapi', 'salju', 'api', 'air terjun', 'jembatan', 'menara', 'istana',
  'hantu', 'vampir', 'robot', 'alien', 'putri duyung', 'naga', 'penyihir', 'zombie', 'ninja', 'bajak laut', 'detektif', 'polisi', 'dokter', 'astronot', 'badut', 'raja', 'koki', 'pemadam kebakaran', 'guru', 'pencuri',
  'sepak bola', 'basket', 'renang', 'mancing', 'tidur', 'menangis', 'tertawa', 'menari', 'bernyanyi', 'selfie', 'jatuh cinta', 'mimpi buruk', 'macet', 'banjir', 'ulang tahun', 'liburan', 'berkemah', 'kemping', 'piknik', 'mudik'
];

export const SK_WORDS_EN = [
  'cat', 'dog', 'elephant', 'giraffe', 'snake', 'fish', 'bird', 'butterfly', 'spider', 'turtle', 'crocodile', 'lion', 'rabbit', 'chicken', 'duck', 'monkey', 'octopus', 'shark', 'ant', 'cow',
  'house', 'car', 'bicycle', 'airplane', 'ship', 'train', 'rocket', 'helicopter', 'motorbike', 'bus', 'umbrella', 'glasses', 'hat', 'shoe', 'shirt', 'watch', 'key', 'padlock', 'lamp', 'candle',
  'guitar', 'piano', 'drum', 'camera', 'television', 'laptop', 'phone', 'chair', 'table', 'bed', 'door', 'window', 'ladder', 'scissors', 'pencil', 'book', 'glass', 'plate', 'spoon', 'fork',
  'banana', 'apple', 'watermelon', 'pineapple', 'carrot', 'corn', 'pizza', 'burger', 'ice cream', 'birthday cake', 'coffee', 'egg', 'bread', 'donut', 'candy', 'chocolate', 'cheese', 'hot dog', 'popcorn', 'sushi',
  'sun', 'moon', 'star', 'rainbow', 'cloud', 'rain', 'lightning', 'mountain', 'beach', 'tree', 'flower', 'cactus', 'island', 'volcano', 'snowman', 'fire', 'waterfall', 'bridge', 'tower', 'castle',
  'ghost', 'vampire', 'robot', 'alien', 'mermaid', 'dragon', 'witch', 'zombie', 'ninja', 'pirate', 'detective', 'police', 'doctor', 'astronaut', 'clown', 'king', 'chef', 'firefighter', 'teacher', 'thief',
  'football', 'basketball', 'swimming', 'fishing', 'sleeping', 'crying', 'laughing', 'dancing', 'singing', 'selfie', 'falling in love', 'nightmare', 'traffic jam', 'flood', 'birthday', 'holiday', 'camping', 'picnic', 'skateboard', 'kite'
];

export const skWordList = (lang: 'id' | 'en') => (lang === 'en' ? SK_WORDS_EN : SK_WORDS_ID);

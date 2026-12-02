/* Deep Cover answer sets (Bahasa Indonesia).
 * Each list runs from the most obvious answer to the rarest. Aliases follow a "/".
 * The one marked "*" is the Mole: the answer that is most satisfying to land on (not always the rarest). */

export interface Prompt { id: string; q: string; icon: string; list: string }

import { MORE } from './data-pop';
import { WORLD1 } from './data-world1';
import { WORLD2 } from './data-world2';
import { WORLD3 } from './data-world3';
import { WORLD4 } from './data-world4';
import { EXTRA } from './data-extra';
import { N1 } from './data-n1';
import { N2 } from './data-n2';
import { N3 } from './data-n3';
import { N4 } from './data-n4';
import { N5 } from './data-n5';
import { N6 } from './data-n6';
import { N7 } from './data-n7';
import { N8 } from './data-n8';
import { N9 } from './data-n9';
import { N10 } from './data-n10';
import { N11 } from './data-n11';
import { N12 } from './data-n12';
import { N13 } from './data-n13';
import { N14 } from './data-n14';
import { N15 } from './data-n15';
import { N16 } from './data-n16';
import { N17 } from './data-n17';
import { N18 } from './data-n18';
import { N19 } from './data-n19';
import { N20 } from './data-n20';
import { N21 } from './data-n21';
import { N22 } from './data-n22';

const BASE: Prompt[] = [
  { id: 'laut', icon: '🐠', q: 'Sebutkan hewan yang hidup di laut', list:
    'ikan hiu/hiu|paus/ikan paus|lumba-lumba/lumba lumba|gurita|cumi-cumi/cumi|kepiting|udang|ubur-ubur/ubur ubur|bintang laut|kuda laut|penyu|lobster|kerang|tuna/ikan tuna|anjing laut|singa laut|ikan pari/pari|belut laut|tiram|bulu babi|teripang|ikan badut/nemo|karang|anemon laut/anemon|orca/paus pembunuh|ikan kakap/kakap|ikan kerapu/kerapu|ikan tongkol/tongkol|ikan cakalang/cakalang|ikan tenggiri/tenggiri|ikan marlin/marlin|ikan todak/todak|ikan barakuda/barakuda|belut moray/moray|dugong/duyung|walrus|sotong|kerang hijau|rajungan|ikan sarden/sarden|ikan teri/teri|ikan layur/layur|ikan kembung/kembung|ikan bandeng/bandeng|ikan buntal/buntal|ikan napoleon/napoleon|ikan kakatua|ikan lepu/lepu|nautilus|*krill|ikan sunglir|ikan lentera|siput laut|kepiting kenari|ikan sidat|axolotl laut|cacing laut|paus sperma|hiu paus|hiu martil|ikan oarfish/oarfish|ikan sunfish/mola mola|ikan angler/anglerfish|ikan coelacanth/coelacanth|ikan raja laut|isopoda raksasa|ikan blobfish/blobfish|nudibranch|ikan gobi/gobi' },
  { id: 'buah', icon: '🍎', q: 'Sebutkan buah-buahan', list:
    'apel|pisang|jeruk|mangga|anggur|semangka|pepaya|nanas|stroberi/strawberry|durian|rambutan|melon|alpukat|jambu|salak|manggis|kelengkeng/lengkeng|nangka|sirsak|belimbing|markisa|naga/buah naga|kiwi|pir|leci|duku|langsat|cempedak|sawo|jambu biji|jambu air|kedondong|ceri/cherry|kelapa|delima|blueberry|matoa|kesemek|zaitun|kurma|lemon|jeruk nipis|mangga muda|srikaya|kepel|*buah merah|bisbul|gandaria|menteng|kawista|mundu|kemang|lobi-lobi|buni|kecapi|ciplukan|namnam|kokosan|rukem|jamblang|binjai|kelubi|matoa papua|tin/buah tin|plum|aprikot|persik|raspberry|blackberry|cranberry|mulberry/murbei|carica|pulasan|terap|kandis|asam kandis|bacang|kweni' },
  { id: 'kota', icon: '🏙️', q: 'Sebutkan kota di Indonesia', list:
    'jakarta|surabaya|bandung|medan|yogyakarta/jogja/yogya|semarang|makassar|bali|malang|palembang|bogor|solo/surakarta|denpasar|batam|pekanbaru|padang|bekasi|tangerang|depok|balikpapan|manado|pontianak|banjarmasin|samarinda|jayapura|kupang|mataram|ambon|cirebon|bandar lampung/lampung|jambi|bengkulu|serang|palu|kendari|gorontalo|ternate|sorong|tasikmalaya|kediri|madiun|magelang|salatiga|pekalongan|tegal|purwokerto|sukabumi|cimahi|banjar|probolinggo|pasuruan|mojokerto|blitar|batu|binjai|tebing tinggi|pematangsiantar/siantar|sibolga|tanjungbalai|bukittinggi|payakumbuh|sawahlunto|padang panjang|pariaman|solok|dumai|tanjungpinang|lubuklinggau|prabumulih|pagar alam|metro|cilegon|banjarbaru|palangka raya/palangkaraya|singkawang|bontang|tarakan|bitung|tomohon|kotamobagu|palopo|parepare|baubau|bima|tual|tidore|*sabang|langsa|lhokseumawe|subulussalam|gunungsitoli|padangsidimpuan|sungai penuh|pangkalpinang' },
  { id: 'provinsi', icon: '🗺️', q: 'Sebutkan provinsi di Indonesia', list:
    'jawa barat|jawa timur|jawa tengah|bali|dki jakarta/jakarta|di yogyakarta/yogyakarta/diy|sumatera utara|aceh|banten|sumatera barat|papua|sulawesi selatan|kalimantan timur|riau|sumatera selatan|lampung|kalimantan barat|sulawesi utara|ntt/nusa tenggara timur|ntb/nusa tenggara barat|kalimantan selatan|jambi|bengkulu|maluku|kalimantan tengah|sulawesi tengah|sulawesi tenggara|kepulauan riau/kepri|bangka belitung/babel|gorontalo|papua barat|maluku utara|sulawesi barat|kalimantan utara|papua tengah|papua selatan|papua pegunungan|*papua barat daya' },
  { id: 'makanan', icon: '🍛', q: 'Sebutkan makanan khas Indonesia', list:
    'nasi goreng|rendang|sate|bakso|gado-gado/gado gado|soto|mie ayam|nasi uduk|pecel lele|martabak|rawon|gudeg|pempek|nasi padang|siomay|batagor|ketoprak|bubur ayam|ayam geprek|nasi kuning|opor ayam|sop buntut|rujak|ayam betutu|coto makassar|konro|papeda|lontong sayur|tahu tek|karedok|lotek|seblak|cilok|tongseng|gulai|semur|pecel|nasi liwet|nasi kucing|tahu gimbal|lumpia|garang asem|empal gentong|nasi jamblang|nasi tutug oncom|kerak telor|asinan|soto betawi|mie aceh|ayam taliwang|plecing kangkung|sate lilit|lawar|ikan bakar|tinutuan/bubur manado|cakalang fufu|ayam rica-rica/rica rica|pallubasa|kapurung|sinonggi|ikan kuah kuning|ayam pansuh|bubur pedas|lempah kuning|gangan|mie celor|pindang patin|tempoyak|*sate klopo|rujak cingur|lontong balap|tahu campur|nasi krawu|sego tempong|brongkos|mangut lele|selat solo|timlo|tengkleng|sate buntel|naniura|arsik|bika ambon' },
  { id: 'asia', icon: '🌏', q: 'Sebutkan negara di Asia', list:
    'jepang|china/tiongkok/cina|korea selatan/korea|indonesia|india|thailand|malaysia|singapura|vietnam|filipina|arab saudi|korea utara|pakistan|iran|irak|turki|israel|palestina|myanmar|kamboja|laos|brunei/brunei darussalam|nepal|bangladesh|sri lanka|afganistan/afghanistan|qatar|uni emirat arab/uae/emirat|kuwait|yordania|lebanon|suriah|yaman|oman|bahrain|mongolia|taiwan|kazakhstan|uzbekistan|maladewa/maldives|timor leste|tajikistan|kirgistan|turkmenistan|georgia|armenia|azerbaijan|siprus|*bhutan' },
  { id: 'eropa', icon: '🏰', q: 'Sebutkan negara di Eropa', list:
    'inggris|prancis/perancis|jerman|italia|spanyol|belanda|portugal|rusia|swiss|belgia|swedia|norwegia|denmark|finlandia|yunani|polandia|austria|irlandia|ukraina|kroasia|ceko|hongaria|rumania|serbia|islandia|skotlandia|turki|bulgaria|slovakia|slovenia|bosnia|albania|estonia|latvia|lituania|belarus|moldova|makedonia utara/makedonia|montenegro|luksemburg|malta|monako|andorra|siprus|kosovo|*liechtenstein|san marino|vatikan|wales' },
  { id: 'warna', icon: '🎨', q: 'Sebutkan nama warna', list:
    'merah|biru|hijau|kuning|hitam|putih|ungu|oranye/jingga/orange|pink/merah muda|coklat/cokelat|abu-abu/abu abu|emas|perak|krem|biru muda|tosca/toska|navy|maroon/marun|magenta|cyan/sian|nila|lilac|lavender|salem|peach|mint|olive/zaitun|khaki|beige|turquoise|indigo|fuchsia|burgundy|teal|coral/koral|mustard|charcoal|ivory/gading|lemon|violet|aqua|tembaga|perunggu|kunyit|*vermilion|ochre/oker|sepia|cerulean|chartreuse|amaranth|periwinkle|mauve|taupe|puce|celadon|viridian|sienna' },
  { id: 'musik', icon: '🎸', q: 'Sebutkan alat musik', list:
    'gitar|piano|drum|biola|seruling/suling|gendang|angklung|bass|saksofon/saxophone|terompet|harmonika|ukulele|keyboard|biola cello/cello|gamelan|kolintang|sasando|kecapi|rebana|gong|tamborin|marakas|triangle|harpa|akordeon|klarinet|trombon|tuba|flute|xilofon/xylophone|kendang|bonang|saron|gambang|kenong|rebab|tifa|talempong|calung|bedug|kulintang|serunai|gordang sambilan|tehyan|sape|*sasando rote|didgeridoo|bagpipe|banjo|mandolin|sitar|oboe|fagot/bassoon|celesta|theremin|marimba|vibrafon|glockenspiel|kalimba|hang drum|ocarina' },
  { id: 'pahlawan', icon: '🎖️', q: 'Sebutkan pahlawan nasional Indonesia', list:
    'soekarno/sukarno|mohammad hatta/hatta|ki hajar dewantara|diponegoro/pangeran diponegoro|kartini/ra kartini|cut nyak dhien|pattimura|jenderal sudirman/sudirman|imam bonjol/tuanku imam bonjol|sultan hasanuddin|bung tomo|ahmad yani|dewi sartika|cut nyak meutia|teuku umar|sisingamangaraja|i gusti ngurah rai/ngurah rai|tjokroaminoto|wr supratman/supratman|ki hadjar|tan malaka|sutan sjahrir/sjahrir|douwes dekker|cipto mangunkusumo|husni thamrin/mh thamrin|martha christina tiahahu|kapitan pattimura|pangeran antasari|sultan agung|untung suropati|ahmad dahlan/kh ahmad dahlan|hasyim asyari/kh hasyim asyari|fatmawati|nyi ageng serang|robert wolter monginsidi/monginsidi|slamet riyadi|abdul muis|adisucipto|halim perdanakusuma|yos sudarso|*frans kaisiepo|silas papare|marthen indey|opu daeng risadju|maria walanda maramis|lafran pane|sultan mahmud badaruddin|raden inten|tuanku tambusai|radin inten ii|johannes leimena|izaak huru doko|herman johannes' },
  { id: 'profesi', icon: '👷', q: 'Sebutkan pekerjaan atau profesi', list:
    'dokter|guru|polisi|tentara|pilot|petani|nelayan|perawat|insinyur|pengacara|koki/chef|programmer|pedagang|sopir|arsitek|dosen|wartawan/jurnalis|akuntan|bidan|apoteker|hakim|jaksa|pemadam kebakaran|tukang|montir|penjahit|desainer|fotografer|youtuber|penyanyi|aktor|pelukis|penulis|detektif|satpam|kurir|barista|pramugari|nahkoda|masinis|diplomat|psikolog|dokter gigi|dokter hewan|notaris|ahli gizi|penerjemah|editor|animator|sutradara|*sommelier|kartografer|arkeolog|paleontolog|ahli forensik|juru sita|penilai/appraiser|aktuaris|sinden|dalang|abdi dalem|pawang hujan|tukang pos|tukang patri|sangrai|penyelam mutiara|perajin keris/empu' },
  { id: 'olahraga', icon: '⚽', q: 'Sebutkan cabang olahraga', list:
    'sepak bola|bulu tangkis/badminton|basket|voli|renang|tenis|tenis meja/pingpong|lari|tinju|silat/pencak silat|futsal|karate|taekwondo|golf|bersepeda|catur|panahan|angkat besi|senam|bowling|biliar|baseball|softball|rugby|hoki|skateboard|surfing/selancar|panjat tebing|anggar|judo|gulat|dayung|kano|polo air|loncat indah|lompat jauh|lompat tinggi|lempar lembing|tolak peluru|maraton|triatlon|sepak takraw|sumpitan|karapan sapi|pacu jalur|*sepak bola api|kriket|curling|bobsled|luge|biathlon|lacrosse|squash|bridge|esports|parkour|paralayang|layang-layang' },
  { id: 'rempah', icon: '🌶️', q: 'Sebutkan bumbu dapur atau rempah', list:
    'bawang merah|bawang putih|cabai/cabe|garam|merica/lada|kunyit|jahe|lengkuas|kemiri|ketumbar|serai/sereh|daun salam|daun jeruk|kencur|gula|kecap|terasi|asam jawa|kayu manis|cengkeh|pala|jinten/jintan|kapulaga|bunga lawang/pekak|vanili|santan|micin/msg|saus tiram|daun pandan|daun kemangi/kemangi|andaliman|kluwek/kluwak|asam kandis|temu kunci|temulawak|lada hitam|paprika|oregano|basil|rosemary|thyme|kari|*andaliman batak|bunga kecombrang/kecombrang|daun kunyit|daun mangkokan|asam sunti|kas-kas|adas|fenugreek/kelabat|saffron/kunyit saffron|sumac|kayu secang|kemukus|cabe jawa|keluak' },
  { id: 'sayur', icon: '🥬', q: 'Sebutkan sayuran', list:
    'bayam|kangkung|wortel|kol/kubis|brokoli|sawi|kentang|tomat|timun/mentimun|terong|buncis|kacang panjang|labu siam|jagung|selada|kembang kol|tauge/toge|paprika|seledri|daun singkong|pare|nangka muda|rebung|jamur|lobak|bit|asparagus|okra|labu|kecipir|daun pepaya|genjer|pakis|katuk|kelor|daun melinjo|melinjo|petai/pete|jengkol|leunca|oyong/gambas|kailan|pakcoy|selada air|*kenikir|daun beluntas|daun ubi jalar|pucuk labu|bunga turi|pepaya muda|daun kecombrang|lembayung|rampai|kemangi|sintrong|takokak|poh-pohan' },
  { id: 'mamalia', icon: '🐘', q: 'Sebutkan hewan mamalia darat', list:
    'kucing|anjing|sapi|kambing|kuda|gajah|harimau|singa|monyet|kelinci|tikus|beruang|jerapah|zebra|kerbau|babi|domba|rusa|kanguru|orangutan|gorila|badak|kuda nil|serigala|rubah|tupai|panda|koala|unta|landak|kelelawar|cheetah|macan tutul|hyena|babi hutan|anoa|babirusa|komodo|tapir|trenggiling|kukang|tarsius|beruang madu|musang|luwak|kancil|banteng|bekantan|siamang|owa|kuskus|walabi|*kuskus beruang|binturong|celurut|tikus mondok|platipus|armadillo|sloth/kungkang|lemur|okapi|wombat|tasmanian devil|aardvark|meerkat|caracal|serval|pika|capybara|jerboa|fossa' },
  { id: 'burung', icon: '🐦', q: 'Sebutkan jenis burung', list:
    'ayam|bebek|merpati|elang|burung hantu|kakatua|beo|nuri|gagak|pipit|kenari|jalak|perkutut|merak|angsa|kalkun|bangau|pelikan|flamingo|pinguin|burung unta|kolibri|cendrawasih|rangkong|maleo|kasuari|kutilang|murai|lovebird|parkit|camar|walet|kepodang|trucukan|cucak rowo|tekukur|elang jawa|garuda|kuntul|blekok|belibis|puyuh|*jalak bali|elang bondol|julang|enggang|serindit|kipasan|cikalang|cangak|jabiru|kiwi|emu|kondor|albatros|kakapo|hoatzin|shoebill|toucan' },
  { id: 'serangga', icon: '🐞', q: 'Sebutkan serangga', list:
    'semut|nyamuk|lalat|kupu-kupu/kupu kupu|lebah|kecoa|belalang|capung|kumbang|jangkrik|rayap|kunang-kunang/kunang kunang|tawon|ngengat|kutu|walang sangit|tonggeret/garengpung|kepik|lipas|undur-undur/undur undur|kumbang tanduk|kutu busuk|ulat|gangsir|belalang sembah|walang kadung|wereng|lalat buah|kumbang kotoran|*kupu-kupu gajah|kepinding|tungau|lalat capung|serangga ranting|belalang daun|kumbang badak|kumbang rusa|lebah madu|lebah tukang kayu|tawon kertas|semut rangrang|semut api|kecoa madagaskar|kutu loncat|thrips|lalat kuda|anggang-anggang' },
  { id: 'langit', icon: '🪐', q: 'Sebutkan benda langit', list:
    'matahari|bulan|bintang|bumi|mars|jupiter|saturnus|venus|merkurius|uranus|neptunus|pluto|komet|meteor|asteroid|galaksi|bima sakti|nebula|lubang hitam/black hole|rasi bintang|planet|satelit|bintang jatuh|gerhana|supernova|katai putih|raksasa merah|sabuk asteroid|halley/komet halley|andromeda|orion|polaris|sirius|betelgeuse|bintang kejora|bintang biduk/biduk|pleiades/bintang tujuh|ceres|titan|europa|ganymede|io|callisto|phobos|deimos|*oumuamua|quasar|pulsar|magnetar|bintang neutron|awan oort|sabuk kuiper|eris|makemake|haumea|sedna|enceladus|triton|charon|proxima centauri|alpha centauri|kanopus|vega|antares|rigel' },
  { id: 'tubuh', icon: '🫀', q: 'Sebutkan bagian tubuh manusia', list:
    'kepala|tangan|kaki|mata|hidung|telinga|mulut|rambut|jari|jantung|paru-paru/paru paru|perut|lutut|siku|bahu|leher|gigi|lidah|bibir|alis|dagu|pipi|dahi|punggung|pinggang|dada|kuku|tulang|otak|hati|ginjal|lambung|usus|darah|kulit|telapak kaki|tumit|pergelangan|ketiak|pusar|betis|paha|bulu mata|kelopak mata|tenggorokan|amandel|pankreas|limpa|empedu|*tulang ekor|kerongkongan|diafragma|tulang selangka|tempurung lutut|tulang belikat|uvula/anak tekak|apendiks/usus buntu|kelenjar tiroid|hipotalamus|retina|kornea|iris|koklea|tulang sanggurdi|tulang martil|tulang landasan|hipofisis|epiglotis|tulang hioid' },
  { id: 'dapur', icon: '🍳', q: 'Sebutkan benda di dapur', list:
    'kompor|panci|wajan|piring|sendok|garpu|pisau|gelas|kulkas|talenan|mangkuk|sutil/spatula|blender|rice cooker/penanak nasi|dispenser|teko|ceret|oven|microwave|toples|saringan|parutan|ulekan|cobek|celemek|serbet|rak piring|tempat sampah|wastafel|keran|spons|sabun cuci piring|panci presto/presto|dandang|kukusan|serokan|centong|sodet|gunting|pembuka botol|termos|nampan|baskom|kain lap|tusuk sate|mixer|timbangan|*lumpang|lesung|alu|tampah|kendil|anglo|tungku|siwur|irus|entong|pengki|tudung saji|dulang|tenggok' },
  { id: 'mobil', icon: '🚗', q: 'Sebutkan merek mobil', list:
    'toyota|honda|suzuki|daihatsu|mitsubishi|nissan|bmw|mercedes/mercedes-benz/mercy|hyundai|wuling|kia|mazda|ferrari|lamborghini|tesla|ford|chevrolet|volkswagen/vw|audi|porsche|isuzu|lexus|subaru|datsun|chery|byd|peugeot|renault|volvo|jeep|land rover|mini|fiat|jaguar|bentley|rolls-royce/rolls royce|maserati|bugatti|mclaren|aston martin|esemka|mg|dfsk|geely|haval|proton|perodua|citroen|alfa romeo|lancia|*koenigsegg|pagani|lotus|dodge|cadillac|lincoln|buick|chrysler|skoda|seat|saab|tata|mahindra|lada|dacia|cupra|polestar|rivian|lucid' },
  { id: 'pulau', icon: '🏝️', q: 'Sebutkan pulau di Indonesia', list:
    'jawa|sumatera|kalimantan/borneo|sulawesi|papua|bali|lombok|madura|flores|sumba|timor|bangka|belitung|batam|bintan|nias|komodo|seram|halmahera|buru|ambon|ternate|tidore|rinca|gili trawangan|karimunjawa|wakatobi|raja ampat|biak|yapen|morotai|alor|rote|sabu|simeulue|weh|enggano|mentawai|siberut|natuna|anambas|lingga|selayar|buton|muna|wangi-wangi|derawan|nusa penida|nusa lembongan|bawean|kangean|*miangas|rondo|pulau seribu|sangihe|talaud|banda|kei|aru|tanimbar|wetar|kisar|lembata|adonara|solor|sumbawa|moyo|salawati|misool|waigeo|batanta' },
  { id: 'gunung', icon: '⛰️', q: 'Sebutkan gunung di Indonesia', list:
    'bromo|merapi|semeru|rinjani|kerinci|agung|tangkuban perahu|krakatau|jayawijaya/puncak jaya|sinabung|lawu|slamet|sindoro|sumbing|merbabu|gede|pangrango|salak|ciremai|batur|tambora|kelud|arjuno|welirang|ijen|raung|argopuro|papandayan|guntur|galunggung|dempo|marapi|singgalang|tandikat|talang|lokon|klabat|soputan|latimojong|bawakaraeng|rantemario|binaiya|kelimutu|inerie|egon|*cartenz/carstensz|trikora|mandala|leuser|sibayak|pusuk buhit|ungaran|muria|andong|prau|cikuray|tampomas|burangrang|patuha|wayang|lompobattang|gamalama|dukono|ibu' },
  { id: 'minuman', icon: '🥤', q: 'Sebutkan minuman', list:
    'air putih|teh|kopi|susu|jus|es teh|es jeruk|soda|cokelat panas/coklat panas|teh manis|es kelapa|jamu|wedang jahe|bandrek|bajigur|es cendol/cendol|es campur|dawet|es doger|sekoteng|wedang ronde|teh tarik|kopi tubruk|kopi susu|es kopi susu|milkshake|smoothie|yoghurt|boba|thai tea|matcha|limun|sirup|es buah|es selendang mayang|*kopi joss|es pisang ijo|wedang uwuh|teh talua|bir pletok|kopi luwak|sarabba|saraba|kunyit asam|beras kencur|cinna|kombucha|kefir|lassi|horchata|sake|tuak|legen|badeg|teh poci|teh kayu aro' },
  { id: 'kue', icon: '🍡', q: 'Sebutkan kue tradisional Indonesia', list:
    'klepon|onde-onde/onde onde|lapis legit|kue lumpur|dadar gulung|serabi|lemper|risoles|pastel|nagasari|kue cubit|martabak manis|bika ambon|getuk|cenil|lupis|kue putu|kue ape|pukis|bolu kukus|kue lapis|wajik|dodol|jenang|kue talam|kue mangkok|kue pancong|kue rangi|kue apem|bugis|kue sus|kastengel|nastar|putri salju|lidah kucing|semprit|kue bawang|kembang goyang|rengginang|kue cucur|kue cincin|kue ku/kue thok|bakpia|wingko babat|lumpia|*kue rangi betawi|kue gapit|kue bangkit|kue sagon|kue jongkong|bingka|kue bolu cukke|barongko|cucuru bayao|kue keranjang|kue keu|jalabia|tape uli|kue tambang|ongol-ongol|carabikang|kue mendut|kue jojorong|kue bika' },
  { id: 'senjata', icon: '🗡️', q: 'Sebutkan senjata', list:
    'pistol|pisau|pedang|bom|senapan|keris|tombak|panah|granat|kapak|golok|celurit|bambu runcing|rudal|meriam|ketapel|tongkat|samurai|belati|revolver|shotgun|sniper|bazoka|tank|ranjau|parang|rencong|kujang|mandau|badik|plasma|cambuk|nunchaku|shuriken|bumerang|tameng|trisula|sumpit|sumpitan|kerambit|*pisau lipat|tonfa|katana|rapier|halberd|morning star|flail|ketapel romawi|trebuchet|ballista|blowgun|garrote|kusarigama|chakram|sai|bo|pedang lightsaber' },
  { id: 'unsur', icon: '⚗️', q: 'Sebutkan unsur kimia', list:
    'oksigen|hidrogen|karbon|nitrogen|besi|emas|perak|tembaga|aluminium|natrium|kalium|kalsium|helium|klorin|belerang/sulfur|fosfor|seng|timah|timbal|raksa/merkuri|magnesium|silikon|neon|uranium|platina|nikel|krom|mangan|kobalt|iodium/yodium|fluorin|argon|titanium|litium|plutonium|radium|barium|boron|berilium|xenon|kripton|radon|arsen|bismut|tungsten/wolfram|iridium|osmium|paladium|rodium|*einsteinium|galium|germanium|indium|telurium|selenium|antimon|kadmium|zirkonium|vanadium|skandium|itrium|lantanum|serium|neodimium|europium|gadolinium|hafnium|tantalum|renium|polonium|astatin|fransium|aktinium|torium|protaktinium|neptunium|amerisium|kurium|nobelium|oganeson|tenesin|moskovium|nihonium|flerovium|livermorium' },
  { id: 'ibukota', icon: '🏛️', q: 'Sebutkan ibu kota negara', list:
    'jakarta|tokyo|london|paris|washington|beijing|seoul|kuala lumpur|bangkok|singapura|canberra|moskow|berlin|roma|madrid|kairo|new delhi|manila|hanoi|riyadh|amsterdam|ottawa|brasilia|buenos aires|mexico city|ankara|teheran|baghdad|islamabad|dhaka|kathmandu|colombo|phnom penh|vientiane|naypyidaw|bandar seri begawan|dili|wellington|lisbon|athena|wina|bern|brussel|stockholm|oslo|kopenhagen|helsinki|dublin|warsawa|praha|budapest|kiev/kyiv|*ulaanbaatar|thimphu|male|astana|tashkent|bishkek|dushanbe|ashgabat|tbilisi|yerevan|baku|nairobi|addis ababa|abuja|pretoria|rabat|tunis|aljir|doha|muskat|sanaa|amman|beirut|damaskus|reykjavik|vaduz|valletta|podgorica|skopje|tirana|chisinau|minsk|vilnius|riga|tallinn' },
  { id: 'tarian', icon: '💃', q: 'Sebutkan tarian tradisional Indonesia', list:
    'tari saman/saman|tari kecak/kecak|tari pendet/pendet|tari piring|tari jaipong/jaipongan|tari reog/reog|tari serampang dua belas|tari tor-tor/tortor|tari legong/legong|tari barong/barong|tari gambyong|tari bedhaya/bedhaya|tari srimpi|tari topeng|tari merak|tari payung|tari zapin|tari yospan|tari cakalele|tari lilin|tari kipas|tari pakarena|tari gandrung|tari remo|tari jathilan/jathilan|tari kuda lumping|tari sigeh pengunten|tari tanggai|tari ma’badong|tari poco-poco|tari maengket|tari lenso|tari tifa|tari perang|tari hudoq|tari gong|tari giring-giring|tari baksa kembang|tari japin|*tari pasambahan|tari randai|tari indang|tari ratoh jaroe|tari likok pulo|tari seudati|tari bines|tari didong|tari sining|tari caci|tari ja’i|tari likurai|tari bidu|tari tobe|tari sajojo|tari musyoh|tari wutukala|tari dero|tari mosehe|tari lariangi' },
  { id: 'transportasi', icon: '🚆', q: 'Sebutkan alat transportasi', list:
    'mobil|motor/sepeda motor|bus|kereta/kereta api|pesawat|kapal|sepeda|becak|ojek|angkot|taksi|truk|helikopter|perahu|delman/andong|bajaj|kapal selam|kapal laut|kapal feri/feri|mrt|lrt|krl|transjakarta|bemo|bentor|odong-odong|gerobak|sampan|speedboat|jetski|skuter|skateboard|otoped|kereta gantung|balon udara|roket|pesawat jet|jet pribadi|tank|ambulans|pemadam kebakaran|*cikar|pedati|bendi|dokar|sado|cidomo|klotok|getek|jukung|pinisi|phinisi|kora-kora|ketinting|lancang kuning|monorel|hovercraft|zeppelin|segway|kereta luncur|gondola' },
  { id: 'pakaian', icon: '👕', q: 'Sebutkan pakaian atau aksesori', list:
    'baju|celana|kaos|kemeja|jaket|rok|sepatu|sandal|topi|kacamata|jam tangan|cincin|kalung|gelang|anting|dasi|sabuk/ikat pinggang|kaus kaki|syal|sarung|batik|kebaya|peci|jilbab/hijab/kerudung|piyama|jas|sweater|hoodie|celana jeans/jeans|celana pendek|daster|gamis|baju koko|blangkon|beskap|ulos|songket|tenun|sarung tangan|mantel|rompi|kardigan|legging|bros|bandana|*kopiah|udeng|destar|tengkuluk|selendang|kemben|surjan|kain lurik|baju bodo|baju kurung|koteka|sasirangan|tapis|ikat|jarik|stagen|kutubaru' },
  { id: 'bunga', icon: '🌸', q: 'Sebutkan nama bunga', list:
    'mawar|melati|anggrek|matahari/bunga matahari|tulip|lily/lili|kamboja|sakura|teratai|lavender|kenanga|sedap malam|kembang sepatu|bougenville/bugenvil|aster|dahlia|krisan|anyelir|lidah buaya|edelweiss|rafflesia/rafflesia arnoldi|bunga bangkai|cempaka|kertas|kaca piring|asoka|soka|melati air|alamanda|azalea|begonia|kana|geranium|gerbera|iris|kemuning|kecubung|mawar putih|bunga pukul empat|*wijayakusuma|amarilis|kamelia|peony|hydrangea|magnolia|daisy|forget me not|poppy|marigold|zinnia|anemon|freesia|gardenia|jasmine|lotus|petunia|primrose|seruni|tasbih|telang|tapak dara|kenikir|krokot' },
  { id: 'uang', icon: '💵', q: 'Sebutkan mata uang dunia', list:
    'rupiah|dolar/dollar|euro|yen|ringgit|won|yuan/renminbi|rupee|baht|peso|pound/poundsterling|riyal|dirham|dong|franc|rubel|lira|krona|real|rand|dinar|shekel|kyat|riel|kip|taka|afgani|tenge|som|lari|dram|manat|forint|zloty|leu|lev|kuna|hryvnia|kwacha|naira|cedi|shilling|birr|*tugrik|ngultrum|rufiyaa|pataca|kina|vatu|tala|pa’anga|guarani|boliviano|sol|colon|cordoba|lempira|quetzal|balboa|gourde|bitcoin' },
  { id: 'wayang', icon: '🎭', q: 'Sebutkan tokoh wayang', list:
    'arjuna|semar|gatotkaca|bima|petruk|gareng|bagong|rama|sinta|rahwana|hanoman|kresna|yudistira|nakula|sadewa|karna|duryudana|sengkuni|drupadi|srikandi|abimanyu|anoman|kumbakarna|wibisana|laksmana|subadra|kunti|bisma|durna|baladewa|antareja|antasena|wisanggeni|togog|bilung|cakil|limbuk|cangik|*sengkuni tua|parikesit|salya|jayadrata|dursasana|burisrawa|aswatama|gandari|destarastra|pandu|kurawa|batara guru|batara narada|batara kala|dewi sri|ontoseno|setyaki|irawan|sumbadra|banowati|supraba|indrajit|sarpakenaka|trijata|sugriwa|subali|anggada' },
  { id: 'suku', icon: '🧑‍🤝‍🧑', q: 'Sebutkan suku bangsa di Indonesia', list:
    'jawa|sunda|batak|minang/minangkabau|bugis|betawi|madura|bali|dayak|aceh|melayu|banjar|sasak|toraja|makassar|ambon|papua|asmat|dani|nias|mentawai|baduy|tengger|osing|bajo|buton|mandar|gorontalo|minahasa|sangihe|tolaki|kaili|ternate|tidore|flores|manggarai|sumba|rote|sabu|timor|alor|lio|ngada|sumbawa|bima|*samin|anak dalam|kubu|sakai|talang mamak|rejang|komering|ogan|lampung|abung|pepadun|dayak kenyah|dayak iban|dayak ngaju|tidung|kutai|punan|mee|korowai|marind|biak|sentani|wamena|moi' },
  { id: 'detektif', icon: '🕵️', q: 'Sebutkan benda yang dibawa detektif', list:
    'kaca pembesar/lup|buku catatan|pulpen|topi|jas hujan/mantel|senter|lencana|pistol|borgol|kamera|ponsel/hp|pipa|kacamata|sarung tangan|payung|peta|radio|walkie talkie|kunci|rokok|kopi|map|surat|foto|koran|jam saku|tongkat|teropong|alat perekam|perekam suara|pinset|kantong bukti|bubuk sidik jari|kuas|kapur|pita garis polisi|meteran|*biola|topi deerstalker|korek api|stetoskop|tali|pisau lipat|obeng|kawat|jepit rambut|kartu nama|uang tunai|tiket kereta|kompas|cermin kecil|botol kecil|sapu tangan|kaus tangan karet|lampu uv|tabung sampel|kunci pas|kartu tarot' }
];

/** Same as engine's norm (kept here so data does not import the engine). */
const key = (x: string) => x.replace(/^[*^]/, '').split('/').map((y) => y.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')).filter(Boolean);

/** Fold a category's extra answers in. Extras are listed best-known first: the first 40% go in a third of
 *  the way down (middling tiers), the rest at the end (the deep tiers). An extra whose first name is already
 *  there just adds its other spellings as aliases. Repeats of an
 *  answer or alias already there are dropped, and the Mole is put back three quarters of the way down. */
export function withExtra(p: Prompt, add: string | undefined): Prompt {
  if (!add) return p;
  const items = p.list.split('|').map((x) => x.trim()).filter(Boolean);
  const seen = new Set(items.flatMap(key));
  const common: string[] = [], deep: string[] = [], fresh: string[] = [];
  for (const raw of add.split('|').map((x) => x.trim()).filter(Boolean)) {
    const ks = key(raw);
    if (!ks.length) continue;
    // a known answer with new spellings: fold the new ones in as aliases
    const at = items.findIndex((x) => key(x).includes(ks[0]));
    if (at >= 0) {
      const extra = raw.replace(/^\^/, '').split('/').slice(1).filter((y) => key(y).every((k) => !seen.has(k)));
      if (extra.length) { items[at] = [items[at], ...extra].join('/'); extra.flatMap(key).forEach((k) => seen.add(k)); }
      continue;
    }
    if (ks.some((k) => seen.has(k))) continue;
    ks.forEach((k) => seen.add(k));
    fresh.push(raw.replace(/^\^/, ''));
  }
  // extras are written best-known first: the first 40% join the middle of the list, the rest go deep
  const split = Math.ceil(fresh.length * 0.4);
  common.push(...fresh.slice(0, split));
  deep.push(...fresh.slice(split));
  if (!common.length && !deep.length) return p;
  const m = items.findIndex((x) => x.startsWith('*'));
  const mole = m >= 0 ? items.splice(m, 1)[0] : undefined;
  const cut = Math.round(items.length * 0.35);
  const all = [...items.slice(0, cut), ...common, ...items.slice(cut), ...deep];
  if (mole) all.splice(Math.round(all.length * 0.75), 0, mole);
  return { ...p, list: all.join('|') };
}

export const PROMPTS: Prompt[] = [...BASE, ...MORE, ...WORLD1, ...WORLD2, ...WORLD3, ...WORLD4, ...N1, ...N2, ...N3, ...N4, ...N5, ...N6, ...N7, ...N8, ...N9, ...N10, ...N11, ...N12, ...N13, ...N14, ...N15, ...N16, ...N17, ...N18, ...N19, ...N20, ...N21, ...N22].map((p) => withExtra(p, EXTRA[p.id]));

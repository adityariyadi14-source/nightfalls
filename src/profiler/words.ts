/* Profiler's files: every suspect the game knows, in Indonesian and English, with what is true of it.
 * One line each: "id|en|tags". A word may sit in two categories (ayam is food and an animal); a suspect fits a
 * clue when any of its entries does. Tags only say what most people would agree on. */

export type Cat = 'food' | 'animal' | 'object' | 'place' | 'science' | 'play';

const FOOD = `apel|apple|fruit tree plant red green sweet raw round seeds
pisang|banana|fruit tree plant yellow sweet raw
jeruk|orange|fruit tree plant orange sweet raw round seeds
mangga|mango|fruit tree plant yellow green sweet raw pit
anggur|grape|fruit plant purple green sweet raw round seeds
semangka|watermelon|fruit plant green red sweet raw round seeds
melon|melon|fruit plant green sweet raw round seeds
nanas|pineapple|fruit plant yellow sweet raw
pepaya|papaya|fruit tree plant orange sweet raw seeds
alpukat|avocado|fruit tree plant green raw pit
ceri|cherry|fruit tree plant red sweet raw pit round
stroberi|strawberry|fruit plant red sweet raw seeds
durian|durian|fruit tree plant yellow sweet raw pit
rambutan|rambutan|fruit tree plant red sweet raw pit round
leci|lychee|fruit tree plant red white sweet raw pit round
kelapa|coconut|fruit tree plant brown white raw round
lemon|lemon|fruit tree plant yellow raw seeds
kurma|date|fruit tree plant brown sweet raw pit
zaitun|olive|fruit tree plant green black raw pit
persik|peach|fruit tree plant orange sweet raw pit round
plum|plum|fruit tree plant purple sweet raw pit round
pir|pear|fruit tree plant green yellow sweet raw seeds
jambu|guava|fruit tree plant green red sweet raw seeds
kiwi|kiwi|fruit plant green brown sweet raw seeds
manggis|mangosteen|fruit tree plant purple white sweet raw
wortel|carrot|veg plant orange raw cook
tomat|tomato|veg fruit plant red raw cook round seeds
kentang|potato|veg plant brown yellow cook
bawang|onion|veg plant white purple cook round
cabai|chili|veg plant red green spicy cook seeds
jagung|corn|veg plant yellow cook sweet
bayam|spinach|veg plant green cook
kubis|cabbage|veg plant green cook raw round
brokoli|broccoli|veg plant green cook
terong|eggplant|veg plant purple cook seeds
timun|cucumber|veg plant green raw seeds
labu|pumpkin|veg plant orange cook seeds round
jamur|mushroom|veg white brown cook
kacang|peanut|plant brown savory snack
nasi|rice|plant white cook savory
roti|bread|flour brown white cook
mie|noodles|flour yellow cook savory
pizza|pizza|flour cook savory round
kue|cake|flour sweet cook
donat|donut|flour sweet cook round snack
biskuit|biscuit|flour sweet snack brown round
pai|pie|flour sweet cook round
sate|satay|meat savory cook brown
bakso|meatball|meat savory cook round brown
rendang|rendang|meat savory spicy cook brown
telur|egg|white cook savory
keju|cheese|yellow savory raw
cokelat|chocolate|sweet brown snack
permen|candy|sweet snack
madu|honey|sweet yellow raw
ikan|fish|meat sea savory cook
udang|shrimp|sea savory cook orange
cumi|squid|sea savory cook white
kepiting|crab|sea savory cook red
ayam|chicken|meat savory cook
daging|beef|meat red cook savory
sosis|sausage|meat savory cook brown
tahu|tofu|plant white savory cook
tempe|tempeh|plant white brown savory cook
kerupuk|cracker|snack savory white
puding|pudding|sweet cook
salad|salad|green raw
sup|soup|savory cook
gula|sugar|sweet white
salak|snakefruit|fruit tree plant brown sweet raw pit
belimbing|starfruit|fruit tree plant yellow green sweet raw seeds
sirsak|soursop|fruit tree plant green white sweet raw seeds
nangka|jackfruit|fruit tree plant yellow sweet raw seeds
sawo|sapodilla|fruit tree plant brown sweet raw seeds
duku|duku|fruit tree plant yellow white sweet raw seeds round
markisa|passionfruit|fruit plant purple yellow raw seeds round
delima|pomegranate|fruit tree plant red sweet raw seeds round
kedondong|ambarella|fruit tree plant green raw pit
buncis|green bean|veg plant green cook
kangkung|water spinach|veg plant green cook
sawi|mustard greens|veg plant green cook
selada|lettuce|veg plant green raw
seledri|celery|veg plant green raw cook
pare|bitter melon|veg plant green cook seeds
lobak|radish|veg plant white raw cook
singkong|cassava|veg plant white brown cook
ubi|sweet potato|veg plant orange purple cook sweet
talas|taro|veg plant purple white cook
jahe|ginger|plant brown spicy
kunyit|turmeric|plant orange yellow
lada|pepper|plant black spicy
kedelai|soybean|plant yellow green cook seeds
soto|soto|savory cook yellow
gulai|gulai|meat savory spicy cook yellow
pempek|pempek|sea savory cook flour
siomay|siomay|sea savory cook flour
batagor|batagor|sea savory cook flour snack
lumpia|spring roll|flour savory snack cook
risoles|risole|flour savory snack cook
pastel|pastel|flour savory snack cook
cireng|cireng|snack savory cook white
seblak|seblak|savory spicy cook
martabak|martabak|flour cook sweet savory
klepon|klepon|sweet green snack round cook
serabi|serabi|flour sweet cook round snack
dodol|dodol|sweet brown snack
bubur|porridge|cook white savory
ketupat|ketupat|plant white cook savory
lontong|lontong|plant white cook savory
opor|opor|meat savory cook white
pecel|pecel|veg savory spicy green
rujak|rujak|fruit sweet spicy raw
tumpeng|tumpeng|plant yellow cook savory
lemper|lemper|plant meat savory snack
kwetiau|kway teow|flour cook savory white
bihun|rice vermicelli|white cook savory
spageti|spaghetti|flour cook savory yellow
burger|burger|flour meat cook savory round
wafel|waffle|flour sweet cook snack
selai|jam|sweet red
mentega|butter|yellow savory
yogurt|yogurt|white sweet
lele|catfish|meat cook savory
tongkol|tuna|sea meat cook savory
kerang|clam|sea cook savory
lobster|lobster|sea cook red savory
bebek|duck|meat savory cook`;

const ANIMAL = `kucing|cat|legs4 fur pet
anjing|dog|legs4 fur pet
kelinci|rabbit|legs4 fur pet white
hamster|hamster|legs4 fur pet small brown
ikan|fish|swim pet egg
burung|bird|fly egg pet
ayam|chicken|farm egg legs2
bebek|duck|farm egg swim fly legs2 white yellow
angsa|goose|farm egg swim fly legs2 white
sapi|cow|legs4 farm big horns spots black white
kambing|goat|legs4 farm fur horns
domba|sheep|legs4 farm fur white
kuda|horse|legs4 farm big fur brown
babi|pig|legs4 farm pink
kerbau|buffalo|legs4 farm big horns black gray
gajah|elephant|legs4 wild big gray
jerapah|giraffe|legs4 wild big spots yellow
zebra|zebra|legs4 wild big stripes black white
harimau|tiger|legs4 wild big stripes orange fur
singa|lion|legs4 wild big fur yellow
beruang|bear|legs4 wild big fur brown black
monyet|monkey|wild fur brown
gorila|gorilla|wild big fur black
rusa|deer|legs4 wild horns brown spots
unta|camel|legs4 big brown
badak|rhino|legs4 wild big horns gray
serigala|wolf|legs4 wild fur gray night
rubah|fox|legs4 wild fur orange night
panda|panda|wild big fur black white
koala|koala|wild fur gray
kanguru|kangaroo|wild big brown
tikus|mouse|legs4 small fur gray night
kelelawar|bat|fly night fur black
elang|eagle|fly wild egg brown
merpati|pigeon|fly egg gray
kakatua|cockatoo|fly egg white pet
penguin|penguin|swim egg legs2 black white
paus|whale|swim wild big gray
hiu|shark|swim wild big gray
gurita|octopus|swim wild
kepiting|crab|swim egg red
penyu|turtle|swim egg green
katak|frog|swim egg small green
buaya|crocodile|swim egg wild big green
ular|snake|wild egg green
kadal|lizard|egg small green legs4
cicak|gecko|egg small legs4 night
semut|ant|insect small black egg
lebah|bee|insect fly small yellow black stripes egg
nyamuk|mosquito|insect fly small night egg
lalat|fly|insect fly small black egg
kumbang|beetle|insect fly small black egg
capung|dragonfly|insect fly small egg
belalang|grasshopper|insect small green egg
siput|snail|small egg
ulat|caterpillar|small green
cacing|worm|small
landak|hedgehog|legs4 small night
tupai|squirrel|legs4 fur small brown
flamingo|flamingo|fly egg legs2 pink
merak|peacock|egg legs2 blue green
bunglon|chameleon|egg small green legs4
cendrawasih|bird of paradise|fly egg wild
jalak|starling|fly egg black
kenari|canary|fly egg yellow pet small
beo|myna|fly egg black pet
kalkun|turkey|farm egg legs2
puyuh|quail|farm egg small legs2 brown
hiena|hyena|legs4 wild spots fur night
macan|leopard|legs4 wild big spots yellow fur
cheetah|cheetah|legs4 wild spots yellow fur
orangutan|orangutan|wild big fur orange
simpanse|chimpanzee|wild fur black
komodo|komodo dragon|wild big egg legs4 gray
anoa|anoa|legs4 wild horns black
banteng|banteng|legs4 wild big horns black
kijang|barking deer|legs4 wild brown horns
tapir|tapir|legs4 wild big black white
trenggiling|pangolin|legs4 wild night brown
musang|civet|legs4 wild night fur
walrus|walrus|swim big brown
pari|stingray|swim wild gray
belut|eel|swim
lele|catfish|swim
cupang|betta|swim pet small red blue
lobster|lobster|swim egg red
udang|shrimp|swim egg small
kerang|clam|swim small
kelomang|hermit crab|small pet
kecoak|cockroach|insect small brown night egg
jangkrik|cricket|insect small brown night egg
rayap|termite|insect small white egg
kutu|louse|insect small egg
tawon|wasp|insect fly small yellow black stripes egg
kalajengking|scorpion|small black night
lipan|centipede|small night
kodok|toad|swim egg small brown green
salamander|salamander|swim egg small legs4
iguana|iguana|egg green legs4
biawak|monitor lizard|egg legs4 wild gray
emu|emu|egg legs2 big brown wild
kasuari|cassowary|egg legs2 big black wild
pelikan|pelican|fly swim egg white legs2
bangau|stork|fly egg white legs2
camar|seagull|fly egg white gray legs2
gagak|crow|fly egg black legs2
alpaka|alpaca|legs4 farm fur white brown
keledai|donkey|legs4 farm gray
marmut|guinea pig|legs4 fur pet small`;

const OBJECT = `kursi|chair|wood plastic
meja|table|wood
lemari|wardrobe|wood bedroom big
kasur|mattress|soft bedroom big
bantal|pillow|soft bedroom
selimut|blanket|soft bedroom
lampu|lamp|elec glass
jam|clock|round plastic metal
televisi|television|elec big
kulkas|fridge|elec kitchen big metal
kipas|fan|elec plastic
laptop|laptop|elec school metal
ponsel|phone|elec pocket glass
kamera|camera|elec glass
radio|radio|elec
sendok|spoon|kitchen metal pocket
garpu|fork|kitchen metal sharp
pisau|knife|kitchen metal sharp
piring|plate|kitchen round
gelas|glass|kitchen glass
mangkuk|bowl|kitchen round
panci|pot|kitchen metal
wajan|pan|kitchen metal round
kompor|stove|kitchen metal big
teko|teapot|kitchen
pensil|pencil|school wood write pocket
pulpen|pen|school plastic write pocket
penghapus|eraser|school soft pocket
penggaris|ruler|school plastic wood
buku|book|school
kertas|paper|school
gunting|scissors|school metal sharp
tas|bag|school soft
spidol|marker|school write plastic pocket
kapur|chalk|school write pocket
lem|glue|school
sikat|brush|bathroom plastic
sabun|soap|bathroom pocket
handuk|towel|bathroom soft
cermin|mirror|bathroom glass
ember|bucket|bathroom plastic round
sisir|comb|bathroom plastic pocket
payung|umbrella|metal
kunci|key|metal pocket
koin|coin|metal round pocket
dompet|wallet|pocket soft
botol|bottle|glass plastic
topi|hat|soft
kacamata|glasses|glass
jarum|needle|metal sharp pocket
paku|nail|metal sharp pocket
palu|hammer|metal wood
bola|ball|round
gitar|guitar|wood
lilin|candle|bedroom
vas|vase|glass
jendela|window|glass wood big
pintu|door|wood big
karpet|carpet|soft
boneka|doll|soft bedroom
sofa|sofa|soft big
rak|shelf|wood
laci|drawer|wood
ranjang|bed|wood bedroom big
guling|bolster|soft bedroom
sprei|bedsheet|soft bedroom
gorden|curtain|soft bedroom
setrika|iron|elec metal
blender|blender|elec kitchen plastic
oven|oven|elec kitchen big metal
pemanggang|toaster|elec kitchen metal
dispenser|dispenser|elec kitchen plastic big
termos|thermos|kitchen metal
sumpit|chopsticks|kitchen wood pocket
spatula|spatula|kitchen metal plastic
talenan|cutting board|kitchen wood
saringan|strainer|kitchen metal
cangkir|cup|kitchen glass
toples|jar|kitchen glass plastic
nampan|tray|kitchen plastic metal
serbet|napkin|kitchen soft
celemek|apron|kitchen soft
stapler|stapler|school metal pocket
rautan|sharpener|school plastic pocket
krayon|crayon|school write pocket
kuas|paintbrush|school wood write
map|folder|school plastic
amplop|envelope|school
kalkulator|calculator|school elec plastic pocket
papan|board|school wood big
tinta|ink|school write
pengki|dustpan|plastic
sapu|broom|wood
pel|mop|wood plastic
keset|doormat|soft
gayung|water scoop|bathroom plastic
sampo|shampoo|bathroom plastic
odol|toothpaste|bathroom pocket
pancuran|shower|bathroom metal
kloset|toilet|bathroom big
gantungan|hanger|plastic metal wood
remot|remote|elec plastic pocket
charger|charger|elec plastic pocket
headset|headphones|elec plastic
tablet|tablet|elec glass school
printer|printer|elec school plastic
senter|flashlight|elec metal pocket
baterai|battery|elec pocket metal
korek|lighter|pocket plastic metal
gembok|padlock|metal pocket
obeng|screwdriver|metal sharp
tang|pliers|metal
gergaji|saw|metal sharp
cangkul|hoe|metal wood
tali|rope|soft
kalender|calendar|school
bingkai|picture frame|wood glass
pot|flowerpot|plastic`;


const PLACE = `indonesia|indonesia|country asia red white sea hot big island
jepang|japan|country asia red white sea snow island
tiongkok|china|country asia red yellow sea snow big desert
korea selatan|south korea|country asia red white blue black sea snow
korea utara|north korea|country asia red white blue sea snow
india|india|country asia orange white green blue sea hot big
thailand|thailand|country asia red white blue sea hot
vietnam|vietnam|country asia red yellow sea hot
malaysia|malaysia|country asia red white blue yellow sea hot
singapura|singapore|country asia red white sea hot island english
filipina|philippines|country asia red white blue yellow sea hot island english
arab saudi|saudi arabia|country asia green white sea hot big desert
turki|turkey|country asia europe red white sea snow
iran|iran|country asia green white red sea snow desert
pakistan|pakistan|country asia green white sea hot
mongolia|mongolia|country asia red blue yellow snow big desert
nepal|nepal|country asia red blue white snow
kamboja|cambodia|country asia blue red white sea hot
myanmar|myanmar|country asia yellow green red white sea hot
laos|laos|country asia red blue white hot
brunei|brunei|country asia yellow white black red sea hot
bangladesh|bangladesh|country asia green red sea hot
sri lanka|sri lanka|country asia yellow red green orange sea hot island
kazakhstan|kazakhstan|country asia blue yellow snow big
israel|israel|country asia white blue sea
irak|iraq|country asia red white black green hot desert
afganistan|afghanistan|country asia black red green snow
uni emirat arab|united arab emirates|country asia green white black red sea hot desert
taiwan|taiwan|country asia red blue white sea island
maladewa|maldives|country asia red green sea hot island
timor leste|east timor|country asia red yellow black white sea hot
inggris|england|country europe white red sea snow english
prancis|france|country europe blue white red sea snow
jerman|germany|country europe black red yellow sea snow
italia|italy|country europe green white red sea snow
spanyol|spain|country europe red yellow sea
belanda|netherlands|country europe red white blue sea snow
portugal|portugal|country europe green red yellow sea
rusia|russia|country europe asia white blue red sea snow big
swiss|switzerland|country europe red white snow
belgia|belgium|country europe black yellow red sea snow
swedia|sweden|country europe blue yellow sea snow
norwegia|norway|country europe red white blue sea snow
denmark|denmark|country europe red white sea snow
finlandia|finland|country europe white blue sea snow
yunani|greece|country europe blue white sea
polandia|poland|country europe white red sea snow
austria|austria|country europe red white snow
irlandia|ireland|country europe green white orange sea island english
islandia|iceland|country europe blue white red sea snow island
ukraina|ukraine|country europe blue yellow sea snow
kroasia|croatia|country europe red white blue sea
ceko|czechia|country europe white red blue snow
hongaria|hungary|country europe red white green snow
skotlandia|scotland|country europe blue white sea snow english
rumania|romania|country europe blue yellow red sea snow
mesir|egypt|country africa red white black sea hot desert
afrika selatan|south africa|country africa red white blue green yellow black sea english
nigeria|nigeria|country africa green white sea hot english
kenya|kenya|country africa black red green white sea hot english
maroko|morocco|country africa red green sea hot desert
ghana|ghana|country africa red yellow green black sea hot english
etiopia|ethiopia|country africa green yellow red blue hot
tanzania|tanzania|country africa green yellow black blue sea hot english
aljazair|algeria|country africa green white red sea hot desert big
senegal|senegal|country africa green yellow red sea hot
kamerun|cameroon|country africa green red yellow sea hot
madagaskar|madagascar|country africa white red green sea hot island
sudan|sudan|country africa red white black green sea hot desert big
tunisia|tunisia|country africa red white sea hot desert
amerika serikat|united states|country america red white blue sea snow big english
kanada|canada|country america red white sea snow big english
meksiko|mexico|country america green white red sea hot desert
brasil|brazil|country america green yellow blue white sea hot big
argentina|argentina|country america blue white yellow sea snow big
chili|chile|country america red white blue sea snow desert
peru|peru|country america red white sea
kolombia|colombia|country america yellow blue red sea hot
kuba|cuba|country america blue white red sea hot island
jamaika|jamaica|country america green yellow black sea hot island english
venezuela|venezuela|country america yellow blue red white sea hot
ekuador|ecuador|country america yellow blue red sea hot
australia|australia|country oceania blue white red sea hot big english desert
selandia baru|new zealand|country oceania blue white red sea snow island english
papua nugini|papua new guinea|country oceania red black yellow white sea hot english
fiji|fiji|country oceania blue white red sea hot island english
jakarta|jakarta|city asia indo capital sea hot
bandung|bandung|city asia indo hot
surabaya|surabaya|city asia indo sea hot
medan|medan|city asia indo hot
yogyakarta|yogyakarta|city asia indo hot
semarang|semarang|city asia indo sea hot
makassar|makassar|city asia indo sea hot
denpasar|denpasar|city asia indo sea hot
malang|malang|city asia indo hot
palembang|palembang|city asia indo hot
bogor|bogor|city asia indo hot
padang|padang|city asia indo sea hot
manado|manado|city asia indo sea hot
pontianak|pontianak|city asia indo hot
balikpapan|balikpapan|city asia indo sea hot
solo|solo|city asia indo hot
ambon|ambon|city asia indo sea hot
jayapura|jayapura|city asia indo sea hot
bali|bali|island asia indo sea hot
jawa|java|island asia indo sea hot
sumatra|sumatra|island asia indo sea hot
kalimantan|borneo|island asia indo sea hot
sulawesi|sulawesi|island asia indo sea hot
papua|papua|island asia indo sea hot
lombok|lombok|island asia indo sea hot
flores|flores|island asia indo sea hot
madura|madura|island asia indo sea hot
bangka|bangka|island asia indo sea hot
tokyo|tokyo|city asia capital sea snow
seoul|seoul|city asia capital snow
beijing|beijing|city asia capital snow
bangkok|bangkok|city asia capital hot
kuala lumpur|kuala lumpur|city asia capital hot
manila|manila|city asia capital sea hot
dubai|dubai|city asia sea hot desert
mekah|mecca|city asia hot desert
hong kong|hong kong|city asia sea english
istanbul|istanbul|city europe asia sea snow
paris|paris|city europe capital snow
london|london|city europe capital snow english
roma|rome|city europe capital
berlin|berlin|city europe capital snow
madrid|madrid|city europe capital
moskow|moscow|city europe capital snow
kairo|cairo|city africa capital hot desert
new york|new york|city america sea snow english
sydney|sydney|city oceania sea english`;

const SCIENCE = `matahari|sun|space sky hot light round
bulan|moon|space sky round
bumi|earth|space planet round water
merkurius|mercury|space planet sky hot round
venus|venus|space planet sky hot round
mars|mars|space planet sky red round cold
jupiter|jupiter|space planet sky big round
saturnus|saturn|space planet sky big round
uranus|uranus|space planet big round cold blue
neptunus|neptune|space planet big round cold blue
pluto|pluto|space round cold
bintang|star|space sky hot light
komet|comet|space sky light cold
meteor|meteor|space sky light hot
asteroid|asteroid|space solid
galaksi|galaxy|space light big
nebula|nebula|space light big
lubang hitam|black hole|space black big
bima sakti|milky way|space sky light big
rasi bintang|constellation|space sky light
satelit|satellite|space metal elec tool
roket|rocket|space metal hot tool
astronaut|astronaut|space
stasiun luar angkasa|space station|space metal elec big
teleskop|telescope|tool glass
gerhana|eclipse|sky nature
aurora|aurora|sky nature light cold green
oksigen|oxygen|element gas
hidrogen|hydrogen|element gas
nitrogen|nitrogen|element gas
helium|helium|element gas
neon|neon|element gas light
argon|argon|element gas
klorin|chlorine|element gas green
karbon|carbon|element solid black
emas|gold|element metal solid yellow
perak|silver|element metal solid white
besi|iron|element metal solid
tembaga|copper|element metal solid orange
aluminium|aluminium|element metal solid
timah|tin|element metal solid
seng|zinc|element metal solid
raksa|mercury metal|element metal liquid
nikel|nickel|element metal solid
platina|platinum|element metal solid white
uranium|uranium|element metal solid
kalsium|calcium|element metal solid white
natrium|sodium|element metal solid
kalium|potassium|element metal solid
belerang|sulfur|element solid yellow
fosfor|phosphorus|element solid
silikon|silicon|element solid
titanium|titanium|element metal solid
magnesium|magnesium|element metal solid light
litium|lithium|element metal solid
jantung|heart|body organ red
paru-paru|lungs|body organ
otak|brain|body organ
hati|liver|body organ red
ginjal|kidney|body organ red
lambung|stomach|body organ
usus|intestine|body organ
tulang|bone|body solid white
darah|blood|body liquid red
kulit|skin|body
otot|muscle|body red
gigi|tooth|body solid white
mata|eye|body round
telinga|ear|body
hidung|nose|body
lidah|tongue|body red
rambut|hair|body black
kuku|nail|body solid
sel|cell|body tiny
saraf|nerve|body
bakteri|bacteria|tiny nature
virus|virus|tiny
mikroskop|microscope|tool glass elec
termometer|thermometer|tool glass
magnet|magnet|tool metal solid
kompas|compass|tool metal
timbangan|scale|tool metal
gelas ukur|measuring cylinder|tool glass
tabung reaksi|test tube|tool glass
baterai|battery|tool elec metal
kaca pembesar|magnifying glass|tool glass
stetoskop|stethoscope|tool metal
prisma|prism|tool glass light
laser|laser|tool elec light red
robot|robot|tool elec metal
petir|lightning|nature sky light hot elec
pelangi|rainbow|nature sky light
hujan|rain|nature sky water liquid
salju|snow|nature cold water white solid
awan|cloud|nature sky water white
angin|wind|nature sky
gempa|earthquake|nature
gunung berapi|volcano|nature hot big
tsunami|tsunami|nature water big
tornado|tornado|nature sky big
es|ice|nature cold water solid white
api|fire|nature hot light red orange
embun|dew|nature water liquid
kabut|fog|nature water white
banjir|flood|nature water
lava|lava|nature hot liquid red orange
magma|magma|nature hot liquid red
fosil|fossil|nature solid
kristal|crystal|nature solid
batu|rock|nature solid
air|water|nature water liquid
uap|steam|water gas hot white`;

const PLAY = `sepak bola|football|sport ball team outdoor
basket|basketball|sport ball team indoor
voli|volleyball|sport ball team
bulu tangkis|badminton|sport racket indoor
tenis|tennis|sport ball racket outdoor
tenis meja|table tennis|sport ball racket indoor
golf|golf|sport ball racket outdoor
renang|swimming|sport water
lari|running|sport outdoor
tinju|boxing|sport fight indoor
karate|karate|sport fight indoor
taekwondo|taekwondo|sport fight indoor
pencak silat|pencak silat|sport fight indo
judo|judo|sport fight indoor
gulat|wrestling|sport fight indoor
anggar|fencing|sport fight indoor
panahan|archery|sport outdoor
balap mobil|car racing|sport wheels outdoor
bersepeda|cycling|sport wheels outdoor
selancar|surfing|sport water outdoor
ski|skiing|sport snow outdoor
skateboard|skateboarding|sport wheels outdoor
sepak takraw|sepak takraw|sport ball team indo
futsal|futsal|sport ball team indoor
baseball|baseball|sport ball team racket outdoor
kriket|cricket|sport ball team racket outdoor
rugbi|rugby|sport ball team outdoor
hoki|hockey|sport ball team racket
bowling|bowling|sport ball indoor
biliar|billiards|sport ball racket indoor
catur|chess|board indoor
senam|gymnastics|sport indoor
yoga|yoga|sport indoor
panjat tebing|rock climbing|sport outdoor
angkat besi|weightlifting|sport metal indoor
lompat jauh|long jump|sport outdoor
lompat tinggi|high jump|sport outdoor
polo air|water polo|sport ball team water
dayung|rowing|sport water team outdoor
maraton|marathon|sport outdoor
bola tangan|handball|sport ball team indoor
softball|softball|sport ball team racket outdoor
kasti|kasti|sport ball team racket outdoor indo
seluncur es|ice skating|sport snow indoor
menyelam|diving|sport water
balap motor|motorcycle racing|sport wheels outdoor
gitar|guitar|instrument strings wood
piano|piano|instrument keys wood big
drum|drums|instrument hit big
biola|violin|instrument strings wood
seruling|flute|instrument wind
angklung|angklung|instrument hit bamboo indo
gamelan|gamelan|instrument hit metal indo big
saksofon|saxophone|instrument wind metal
terompet|trumpet|instrument wind metal
harmonika|harmonica|instrument wind metal small
ukulele|ukulele|instrument strings wood small
bass|bass guitar|instrument strings wood elec
keyboard|keyboard|instrument keys elec
cello|cello|instrument strings wood big
harpa|harp|instrument strings wood big
akordeon|accordion|instrument keys wind
klarinet|clarinet|instrument wind wood
trombon|trombone|instrument wind metal
tuba|tuba|instrument wind metal big
xilofon|xylophone|instrument hit wood
marakas|maracas|instrument hit small
tamborin|tambourine|instrument hit metal small
sasando|sasando|instrument strings bamboo indo
kolintang|kolintang|instrument hit wood indo
rebana|rebana|instrument hit wood indo
gong|gong|instrument hit metal indo big
kecapi|kecapi|instrument strings wood indo
suling|suling|instrument wind bamboo indo
kendang|kendang|instrument hit wood indo
segitiga|triangle|instrument hit metal small
pop|pop|genre
rock|rock|genre
jazz|jazz|genre
dangdut|dangdut|genre indo
keroncong|keroncong|genre indo
reggae|reggae|genre
hiphop|hip hop|genre
rap|rap|genre
blues|blues|genre
kpop|k-pop|genre
edm|edm|genre elec
klasik|classical|genre
monopoli|monopoly|board indoor
ular tangga|snakes and ladders|board indoor
domino|dominoes|board indoor
congklak|congklak|board indoor indo wood
ludo|ludo|board indoor
halma|chinese checkers|board indoor
scrabble|scrabble|board indoor
layangan|kite|outdoor indo
yoyo|yo-yo|small
rubik|rubik's cube|small
gasing|spinning top|wood indo small
petak umpet|hide and seek|outdoor
kelereng|marbles|glass small indo
egrang|stilts|bamboo indo outdoor
balap karung|sack race|outdoor indo
tarik tambang|tug of war|team outdoor indo`;


export type Entry = { id: string; en: string; cat: Cat; tags: Set<string> };
const read = (cat: Cat, block: string): Entry[] => block.split('\n').map((l) => { const [id, en, tags] = l.split('|'); return { id, en, cat, tags: new Set(tags.split(' ')) }; });
export const FILES: Entry[] = [...read('food', FOOD), ...read('animal', ANIMAL), ...read('object', OBJECT), ...read('place', PLACE), ...read('science', SCIENCE), ...read('play', PLAY)];

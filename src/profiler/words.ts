/* Profiler's files: every suspect the game knows, in Indonesian and English, with what is true of it.
 * One line each: "id|en|tags". A word may sit in two categories (ayam is food and an animal); a suspect fits a
 * clue when any of its entries does. Tags only say what most people would agree on. */

export type Cat = 'food' | 'animal' | 'object';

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
gula|sugar|sweet white`;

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
bunglon|chameleon|egg small green legs4`;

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
boneka|doll|soft bedroom`;

export type Entry = { id: string; en: string; cat: Cat; tags: Set<string> };
const read = (cat: Cat, block: string): Entry[] => block.split('\n').map((l) => { const [id, en, tags] = l.split('|'); return { id, en, cat, tags: new Set(tags.split(' ')) }; });
export const FILES: Entry[] = [...read('food', FOOD), ...read('animal', ANIMAL), ...read('object', OBJECT)];

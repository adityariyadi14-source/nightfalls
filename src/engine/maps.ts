import type { DeathCause, MapId } from './types';

/**
 * Maps decide where bodies are found and how. Every string is an English phrase; the client
 * translates it on display. Scenes are flavour plus one clue, not hidden hints.
 */
export interface PlanRoom {
  room: string;
  cam: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapDef {
  id: MapId;
  name: string;
  description: string;
  rooms: string[];
  methods: string[];
  /** Realistic mode floor plan on a 100 x 64 grid, one entry per room, plus doors between rooms. */
  plan: PlanRoom[];
  doors: [string, string][];
}

export const MAPS: Record<MapId, MapDef> = {
  village: {
    id: 'village',
    name: 'Village',
    description: 'A sleepy farming village with one road in and none out.',
    rooms: ['the town square', 'the church bell tower', 'the old well', 'the barn', 'the windmill', 'the cemetery', 'the tavern cellar', 'the riverbank'],
    methods: ['Stabbed in the back with a hunting knife.', 'Strangled with a length of rope.', 'Poisoned. The wine glass beside them is still warm.', 'Struck down with a shovel.', 'Drowned and left half in the water.'],
    plan: [
      { room: 'the church bell tower', cam: 'CAM 1A', x: 42, y: 2, w: 16, h: 12 },
      { room: 'the town square', cam: 'CAM 1B', x: 30, y: 18, w: 40, h: 20 },
      { room: 'the tavern cellar', cam: 'CAM 2', x: 4, y: 18, w: 20, h: 14 },
      { room: 'the old well', cam: 'CAM 3', x: 76, y: 18, w: 16, h: 11 },
      { room: 'the barn', cam: 'CAM 4', x: 4, y: 38, w: 22, h: 20 },
      { room: 'the windmill', cam: 'CAM 5', x: 80, y: 34, w: 16, h: 14 },
      { room: 'the cemetery', cam: 'CAM 6', x: 32, y: 44, w: 26, h: 16 },
      { room: 'the riverbank', cam: 'CAM 7', x: 62, y: 52, w: 34, h: 10 }
    ],
    doors: [['the church bell tower', 'the town square'], ['the tavern cellar', 'the town square'], ['the old well', 'the town square'], ['the barn', 'the tavern cellar'], ['the town square', 'the cemetery'], ['the windmill', 'the old well'], ['the cemetery', 'the riverbank'], ['the windmill', 'the riverbank'], ['the barn', 'the cemetery']]
  },
  house: {
    id: 'house',
    name: 'House',
    description: 'One big family house. Every door locks from the inside.',
    rooms: ['the kitchen', 'the living room', 'the basement', 'the attic', 'the bathroom', 'the garden shed', 'the garage', 'the staircase'],
    methods: ['Stabbed with a kitchen knife.', 'Pushed down the stairs. The neck is broken.', 'Smothered with a pillow.', 'Electrocuted in the bathtub.', 'Hit over the head with a frying pan.'],
    plan: [
      { room: 'the attic', cam: 'CAM 1A', x: 38, y: 2, w: 24, h: 10 },
      { room: 'the staircase', cam: 'CAM 2', x: 6, y: 16, w: 16, h: 22 },
      { room: 'the living room', cam: 'CAM 1B', x: 28, y: 16, w: 40, h: 24 },
      { room: 'the kitchen', cam: 'CAM 3', x: 72, y: 16, w: 22, h: 16 },
      { room: 'the bathroom', cam: 'CAM 4', x: 72, y: 36, w: 14, h: 12 },
      { room: 'the basement', cam: 'CAM 5', x: 6, y: 44, w: 28, h: 16 },
      { room: 'the garage', cam: 'CAM 6', x: 40, y: 46, w: 26, h: 14 },
      { room: 'the garden shed', cam: 'CAM 7', x: 86, y: 50, w: 12, h: 11 }
    ],
    doors: [['the attic', 'the living room'], ['the staircase', 'the living room'], ['the living room', 'the kitchen'], ['the kitchen', 'the bathroom'], ['the staircase', 'the basement'], ['the living room', 'the garage'], ['the bathroom', 'the garden shed'], ['the garage', 'the garden shed']]
  },
  hospital: {
    id: 'hospital',
    name: 'Hospital',
    description: 'A night shift at St. Agatha. The nurses see everything.',
    rooms: ['the emergency room', 'the morgue', 'the pharmacy', 'the operating theatre', 'the nurse station', 'the elevator', 'the rooftop', 'the X-ray room'],
    methods: ['Overdosed with morphine through an IV line.', 'Cut with a surgical scalpel.', 'Their life support was switched off.', 'Strangled with a stethoscope.', 'Injected with an air bubble.'],
    plan: [
      { room: 'the rooftop', cam: 'CAM 1A', x: 40, y: 2, w: 20, h: 8 },
      { room: 'the elevator', cam: 'CAM 1B', x: 45, y: 14, w: 10, h: 12 },
      { room: 'the emergency room', cam: 'CAM 2', x: 4, y: 14, w: 30, h: 14 },
      { room: 'the operating theatre', cam: 'CAM 3', x: 66, y: 14, w: 30, h: 14 },
      { room: 'the nurse station', cam: 'CAM 4', x: 26, y: 31, w: 48, h: 11 },
      { room: 'the pharmacy', cam: 'CAM 5', x: 4, y: 46, w: 22, h: 14 },
      { room: 'the morgue', cam: 'CAM 6', x: 34, y: 48, w: 32, h: 12 },
      { room: 'the X-ray room', cam: 'CAM 7', x: 74, y: 46, w: 22, h: 14 }
    ],
    doors: [['the rooftop', 'the elevator'], ['the elevator', 'the nurse station'], ['the emergency room', 'the nurse station'], ['the operating theatre', 'the nurse station'], ['the pharmacy', 'the nurse station'], ['the X-ray room', 'the nurse station'], ['the morgue', 'the nurse station'], ['the emergency room', 'the pharmacy']]
  },
  villa: {
    id: 'villa',
    name: 'Villa',
    description: 'A private villa on a cliff. Champagne, secrets, no signal.',
    rooms: ['the swimming pool', 'the wine cellar', 'the greenhouse', 'the library', 'the terrace', 'the sauna', 'the guest suite', 'the private cinema'],
    methods: ['Drowned in the swimming pool.', 'Poisoned with a glass of vintage red.', 'Struck with a marble statue.', 'Locked in the sauna until the heat won.', 'Shot with a silenced pistol.'],
    plan: [
      { room: 'the terrace', cam: 'CAM 1A', x: 30, y: 2, w: 40, h: 10 },
      { room: 'the swimming pool', cam: 'CAM 1B', x: 30, y: 16, w: 40, h: 18 },
      { room: 'the library', cam: 'CAM 2', x: 4, y: 16, w: 22, h: 18 },
      { room: 'the guest suite', cam: 'CAM 3', x: 74, y: 16, w: 22, h: 18 },
      { room: 'the greenhouse', cam: 'CAM 4', x: 4, y: 40, w: 22, h: 20 },
      { room: 'the private cinema', cam: 'CAM 5', x: 30, y: 40, w: 22, h: 20 },
      { room: 'the sauna', cam: 'CAM 6', x: 56, y: 40, w: 14, h: 12 },
      { room: 'the wine cellar', cam: 'CAM 7', x: 74, y: 40, w: 22, h: 20 }
    ],
    doors: [['the terrace', 'the swimming pool'], ['the library', 'the swimming pool'], ['the guest suite', 'the swimming pool'], ['the greenhouse', 'the library'], ['the private cinema', 'the swimming pool'], ['the sauna', 'the swimming pool'], ['the wine cellar', 'the guest suite'], ['the sauna', 'the wine cellar'], ['the private cinema', 'the greenhouse']]
  }
};

export const MAP_IDS = Object.keys(MAPS) as MapId[];

export const CLUES = [
  'muddy footprints leading away',
  'a torn black glove',
  'the smell of cigar smoke',
  'a single red thread',
  'a broken watch, stopped at the time of death',
  'an ace of spades left on the body',
  'scratch marks on the door',
  'nothing at all. A clean job.'
];

/** Fixed methods for causes that are not a Mafia murder. */
export const CAUSE_METHOD: Partial<Record<DeathCause, string>> = {
  sheriff: 'Shot once, cleanly, through the heart.',
  guilt: 'Took their own life, unable to live with the guilt.',
  bomb: 'Caught in the blast. Little was left to identify.',
  heartbreak: 'No wounds at all. They died of a broken heart.',
  curse: 'No wounds. A frozen smile on their face.'
};

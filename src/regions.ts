/** A dive site: its water, sea floor and who lives there. Counts are per species / flora id. */
export interface Region {
  id: string;
  name: string;
  emoji: string;
  seed: number;
  water: number;
  fog: number;
  /** Multiplier on the scene lights. */
  light: number;
  sand: number;
  mud: number;
  /** Colour of the zone boundary. */
  wall: number;
  fauna: Record<string, number>;
  flora: Record<string, number>;
}

export const REGIONS: Region[] = [
  {
    // Bright, shallow-ish water with the classic Oxford Clay crowd and a coral garden on the floor.
    id: 'clay-bay',
    name: 'Clay Bay',
    emoji: '🪸',
    seed: 7,
    water: 0x22a0bb,
    fog: 0.02,
    light: 1.05,
    sand: 0xe3d3a0,
    mud: 0xa8b8a4,
    wall: 0xfff2c8,
    fauna: {
      ophthalmosaurus: 3,
      cryptoclidus: 4,
      muraenosaurus: 2,
      liopleurodon: 2,
      peloneustes: 3,
      metriorhynchus: 4,
      leedsichthys: 1,
      ammonite: 16,
      belemnite: 14,
    },
    flora: { coral: 40, seaweed: 30, sponge: 16, crinoid: 18 },
  },
  {
    // Warm, green, muddy shallows: oyster beds and urchins, with sharks and armoured fish.
    id: 'shell-shallows',
    name: 'Shell Shallows',
    emoji: '🦪',
    seed: 21,
    water: 0x4fae8c,
    fog: 0.022,
    light: 1.15,
    sand: 0xb9a57a,
    mud: 0x7f7458,
    wall: 0xf3ffd0,
    fauna: {
      hybodus: 5,
      lepidotes: 12,
      metriorhynchus: 2,
      peloneustes: 2,
      ammonite: 10,
      belemnite: 6,
    },
    flora: { gryphaea: 50, urchin: 26, seaweed: 26, sponge: 6 },
  },
  {
    id: 'deep-blue',
    name: 'Deep Blue',
    emoji: '🌌',
    seed: 43,
    water: 0x0f4c75,
    fog: 0.03,
    light: 0.7,
    sand: 0x7d8fa6,
    mud: 0x4d5f78,
    wall: 0x9fc4ff,
    fauna: {
      leedsichthys: 3,
      ophthalmosaurus: 5,
      liopleurodon: 3,
      muraenosaurus: 3,
      cryptoclidus: 1,
      peloneustes: 1,
      metriorhynchus: 1,
      belemnite: 20,
      ammonite: 5,
    },
    flora: { crinoid: 44, sponge: 22, seaweed: 6, coral: 3 },
  },
];

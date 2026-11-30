/** Pure game rules, kept free of three.js so they can be unit tested. */

export interface Candidate {
  id: number;
  /** Centre of the creature in normalised device coords (-1..1). */
  ndcX: number;
  ndcY: number;
  /** Distance in front of the camera; <= 0 means behind it. */
  depth: number;
  /** Straight-line distance from the sub. */
  dist: number;
  /** Max distance at which this creature can be identified. */
  range: number;
  /** Apparent half-height of the creature on screen, in NDC units. */
  apparent: number;
}

/** Radius of the "identify me" circle around screen centre, in half-heights. */
export const RETICLE = 0.34;
/** Once identified, a creature stays identified a little beyond the reticle. */
const STICKY = 1.3;

/**
 * Pick the creature to identify: on screen, in range, and nearest the screen
 * centre. The current target gets a wider tolerance so the card doesn't flicker.
 */
export function pickTarget(cands: Candidate[], aspect: number, current: number | null): number | null {
  let best: number | null = null;
  let bestD = Infinity;
  for (const c of cands) {
    if (c.depth <= 0 || Math.abs(c.ndcX) > 1.05 || Math.abs(c.ndcY) > 1.05) continue;
    const grow = c.id === current ? STICKY : 1;
    if (c.dist > c.range * grow) continue;
    const d = Math.hypot(c.ndcX * aspect, c.ndcY) - Math.min(c.apparent, 0.6) * 0.8;
    if (d > RETICLE * grow) continue;
    if (d < bestD) {
      bestD = d;
      best = c.id;
    }
  }
  return best;
}

/** Outer fraction of the screen, on each side, where a touch turns the sub on the spot. */
export const TURN_EDGE = 0.2;

/**
 * Turn a touch position into yaw/pitch rates in -1..1, with a small dead zone.
 * `thrust` is false in the outer band of the screen: there the sub turns without moving forward.
 */
export function steerInput(px: number, py: number, w: number, h: number): { yaw: number; pitch: number; thrust: boolean } {
  const dz = (v: number) => (Math.abs(v) < 0.08 ? 0 : v - Math.sign(v) * 0.08);
  const inner = (v: number, size: number) => v >= size * TURN_EDGE && v <= size * (1 - TURN_EDGE);
  return {
    yaw: -dz((px - w / 2) / (w / 2)),
    pitch: -dz((py - h / 2) / (h / 2)),
    thrust: inner(px, w) && inner(py, h),
  };
}

/**
 * The sea is a square tile that repeats forever: swim off one side and you are back on the other.
 * It is bigger than the fog lets you see across, so the seams never show.
 */
export const WORLD_SIZE = 250;
export const SURFACE_Y = -4;
const K = (Math.PI * 2) / WORLD_SIZE;

/** Shortest signed offset on the repeating tile (also wraps a coordinate into -size/2..size/2). */
export function wrapDelta(d: number): number {
  return d - WORLD_SIZE * Math.round(d / WORLD_SIZE);
}

/** Gently rolling sea floor. Frequencies are whole multiples of the tile, so it joins up seamlessly. */
export function seabedY(x: number, z: number): number {
  return -42 + 3 * Math.sin(x * 2 * K) * Math.cos(z * 2 * K) + 1.5 * Math.sin(x * 5 * K + z * 4 * K);
}

export type CatchResult = 'predator' | 'prey' | 'escape';

/**
 * What happens when a hunter catches its target. `roll` is 0..1.
 * A fight (both species eat each other) can go either way; a plain chase is eat or escape.
 */
export function resolveCatch(mutual: boolean, roll: number): CatchResult {
  if (mutual) return roll < 1 / 3 ? 'predator' : roll < 2 / 3 ? 'prey' : 'escape';
  return roll < 0.5 ? 'predator' : 'escape';
}

/** Height the sub sinks to when nobody is steering: just above the sea floor, where the interesting things live. */
export const CRUISE_ABOVE_FLOOR = 2.5;

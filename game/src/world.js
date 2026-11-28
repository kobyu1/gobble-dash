// Gobble Dash — stage layouts: haystacks to hide in, ovens and carving
// knives to dodge, corn and feathers to collect, and the escape gate.
// Layouts are built from a seed so a screenshot scene is reproducible.

import { FIELD, STAGES } from './config.js';
import { makeRng, range, shuffle } from './random.js';

function farFrom(spots, x, y, minDist) {
  return spots.every((s) => Math.hypot(s.x - x, s.y - y) > minDist);
}

export function buildStage(index, seed) {
  const def = STAGES[index];
  const rng = makeRng(seed * 7919 + index * 131 + 7);
  const spots = [{ x: 90, y: 360 }, { x: 1180, y: 360 }]; // spawn + gate keep-out
  const taken = (x, y, d) => !farFrom(spots, x, y, d);

  const haystacks = [];
  for (let i = 0; i < def.hayCount; i++) {
    let x, y, tries = 0;
    do {
      x = range(rng, 180, 1080);
      y = range(rng, 130, 600);
      tries++;
    } while (taken(x, y, 130) && tries < 40);
    haystacks.push({ x, y, r: 44 });
    spots.push({ x, y });
  }

  const ovens = [];
  for (let i = 0; i < def.ovenCount; i++) {
    let x, y, tries = 0;
    do {
      x = range(rng, 300, 1000);
      y = range(rng, 140, 590);
      tries++;
    } while (taken(x, y, 170) && tries < 40);
    ovens.push({ x, y, w: 96, h: 70, heat: 0 });
    spots.push({ x, y });
  }

  // Carving knives sweep back and forth along a straight lane.
  const knives = [];
  for (let i = 0; i < def.knifeCount; i++) {
    const horizontal = rng() > 0.5;
    const fixed = range(rng, 130, 590);
    const from = range(rng, 180, 420);
    const to = range(rng, 820, 1100);
    knives.push({
      horizontal,
      fixed,
      from: Math.min(from, to),
      to: Math.max(from, to),
      t: rng(),
      speed: range(rng, 0.14, 0.24) * (1 + index * 0.12),
      size: 30,
    });
  }

  const cornSpots = shuffle(rng, [
    { x: 260, y: 150 }, { x: 480, y: 250 }, { x: 700, y: 140 }, { x: 900, y: 260 },
    { x: 1080, y: 150 }, { x: 340, y: 480 }, { x: 560, y: 560 }, { x: 800, y: 480 },
    { x: 1010, y: 560 }, { x: 640, y: 360 }, { x: 220, y: 330 }, { x: 1140, y: 420 },
  ]);
  const corn = cornSpots.slice(0, def.cornCount).map((c) => ({ ...c, r: 15, got: false, bob: rng() * 6 }));

  const feathers = [];
  for (let i = 0; i < def.featherCount; i++) {
    let x, y, tries = 0;
    do {
      x = range(rng, 220, 1060);
      y = range(rng, 140, 580);
      tries++;
    } while (taken(x, y, 110) && tries < 40);
    feathers.push({ x, y, r: 14, got: false });
    spots.push({ x, y });
  }

  // Fence posts and crates the turkey and farmer must walk around.
  const obstacles = [];
  const obstacleSpots = shuffle(rng, [
    { x: 420, y: 180, w: 70, h: 26 }, { x: 760, y: 520, w: 70, h: 26 },
    { x: 980, y: 200, w: 26, h: 70 }, { x: 300, y: 540, w: 26, h: 70 },
    { x: 640, y: 200, w: 60, h: 60 }, { x: 880, y: 420, w: 60, h: 60 },
  ]);
  for (const o of obstacleSpots.slice(0, 2 + index)) {
    if (farFrom(spots, o.x, o.y, 120)) { obstacles.push(o); spots.push({ x: o.x, y: o.y }); }
  }

  return {
    def,
    index,
    haystacks,
    ovens,
    knives,
    corn,
    feathers,
    obstacles,
    gate: { x: 1212, y: 360, w: 44, h: 150 },
    spawn: { x: 90, y: 360 },
    farmerSpawn: { x: 640, y: 160 },
    timeLeft: 75,
    bounds: { left: 40, right: FIELD.width - 40, top: 84, bottom: FIELD.groundY - 8 },
  };
}

/** Knife position along its lane, ping-ponging. */
export function knifePosition(knife, time) {
  const phase = (knife.t + time * knife.speed) % 2;
  const along = phase < 1 ? phase : 2 - phase;
  const pos = knife.from + (knife.to - knife.from) * along;
  return knife.horizontal ? { x: pos, y: knife.fixed } : { x: knife.fixed, y: pos };
}

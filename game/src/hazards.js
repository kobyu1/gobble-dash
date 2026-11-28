// Gobble Dash — hazards: the glowing oven and the sweeping carving knives.
// Touching either costs the turkey a life (with a brief invulnerability
// window afterwards so one touch is never two).

import { knifePosition } from './world.js';

export function updateHazards(stage, time, dt) {
  for (const oven of stage.ovens) {
    oven.heat = 0.5 + 0.5 * Math.sin(time * 3 + oven.x);
  }
  void dt;
}

/** Knife tip position right now, for collision checks and drawing. */
export function knifeNow(knife, time) {
  return knifePosition(knife, time);
}

function pointInOven(x, y, oven) {
  return Math.abs(x - oven.x) < oven.w / 2 + 8 && Math.abs(y - oven.y) < oven.h / 2 + 8;
}

/**
 * Checks the turkey against every hazard. Returns 'oven' | 'knife' | null.
 * Caller handles the life loss; a null means the turkey is safe this frame.
 */
export function hazardHit(player, stage, time) {
  if (player.hidden || player.invulnerable > 0) return null;
  for (const oven of stage.ovens) {
    if (pointInOven(player.x, player.y, oven)) return 'oven';
  }
  for (const knife of stage.knives) {
    const p = knifeNow(knife, time);
    if (Math.hypot(player.x - p.x, player.y - p.y) < knife.size + 14) return 'knife';
  }
  return null;
}

/** Push the turkey away from the hazard it just touched. */
export function knockback(player, stage, kind, time) {
  let sx = player.x - 640, sy = player.y - 360;
  if (kind === 'oven') {
    const oven = stage.ovens.find((o) => pointInOven(player.x, player.y, o));
    if (oven) { sx = player.x - oven.x; sy = player.y - oven.y; }
  }
  if (kind === 'knife') {
    let best = null, bestD = Infinity;
    for (const knife of stage.knives) {
      const p = knifeNow(knife, time);
      const d = Math.hypot(player.x - p.x, player.y - p.y);
      if (d < bestD) { best = p; bestD = d; }
    }
    if (best) { sx = player.x - best.x; sy = player.y - best.y; }
  }
  const d = Math.hypot(sx, sy) || 1;
  player.x = Math.max(50, Math.min(1230, player.x + (sx / d) * 70));
  player.y = Math.max(100, Math.min(650, player.y + (sy / d) * 70));
  player.invulnerable = 1.6;
}

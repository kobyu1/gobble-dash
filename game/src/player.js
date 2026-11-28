// Gobble Dash — the turkey: running, the Feather Burst dash, hiding in
// haystacks, collecting corn and feathers, and losing lives.

import { PLAYER, FIELD } from './config.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y,
    vx: 0, vy: 0,
    facing: 1, // 1 = right, -1 = left
    moving: false,
    dashTime: 0, dashCooldown: 0,
    hidden: false, hideStack: null,
    invulnerable: 0,
    bobPhase: 0,
    dashTrail: [], // fading feather puffs left behind by a dash
  };
}

export function resetPlayer(player, spawn) {
  player.x = spawn.x; player.y = spawn.y;
  player.vx = 0; player.vy = 0;
  player.dashTime = 0; player.dashCooldown = 0;
  player.hidden = false; player.hideStack = null;
  player.invulnerable = 1.6;
  player.dashTrail = [];
}

/** Nearest haystack the turkey can slip into, or null. */
export function nearestHaystack(player, haystacks) {
  let best = null, bestD = Infinity;
  for (const h of haystacks) {
    const d = Math.hypot(player.x - h.x, player.y - h.y);
    if (d < PLAYER.hideRadius + h.r * 0.4 && d < bestD) { best = h; bestD = d; }
  }
  return best;
}

export function updatePlayer(player, input, stage, dt, onDash) {
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.dashTime > 0) player.dashTime -= dt;

  // A hidden turkey stays put in the hay; E (or moving) slips back out.
  if (player.hidden) {
    const mv = input.moveVector();
    if (mv.x !== 0 || mv.y !== 0) {
      player.hidden = false;
      player.hideStack = null;
      player.invulnerable = Math.max(player.invulnerable, 0.8);
    } else {
      player.vx = 0; player.vy = 0;
      player.moving = false;
      return;
    }
  }

  const mv = input.moveVector();
  player.moving = mv.x !== 0 || mv.y !== 0;
  if (mv.x !== 0) player.facing = mv.x > 0 ? 1 : -1;
  if (player.moving) player.bobPhase += dt * 14;

  const dashing = player.dashTime > 0;
  const speed = dashing ? PLAYER.dashSpeed : PLAYER.runSpeed;
  player.vx = mv.x * speed;
  player.vy = mv.y * speed;

  // Consume a queued dash tap every frame so it never fires minutes later.
  const dashTap = input.dashQueued();
  if (!dashing && (input.dashHeld() || dashTap) && player.dashCooldown <= 0 && player.moving) {
    player.dashTime = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    if (onDash) onDash();
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Stay inside the yard and out of crates and fences.
  const b = stage.bounds;
  player.x = Math.max(b.left, Math.min(b.right, player.x));
  player.y = Math.max(b.top, Math.min(b.bottom, player.y));
  for (const o of stage.obstacles) {
    const cx = Math.max(o.x - o.w / 2, Math.min(player.x, o.x + o.w / 2));
    const cy = Math.max(o.y - o.h / 2, Math.min(player.y, o.y + o.h / 2));
    const dx = player.x - cx, dy = player.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < PLAYER.radius && d > 0.001) {
      player.x = cx + (dx / d) * PLAYER.radius;
      player.y = cy + (dy / d) * PLAYER.radius;
    }
  }

  if (dashing && Math.random() < 0.6) {
    player.dashTrail.push({ x: player.x, y: player.y, life: 0.4 });
  }
  for (const p of player.dashTrail) p.life -= dt;
  player.dashTrail = player.dashTrail.filter((p) => p.life > 0);
}

export function tryHide(player, stage) {
  if (player.hidden) return false;
  const stack = nearestHaystack(player, stage.haystacks);
  if (!stack) return false;
  player.hidden = true;
  player.hideStack = stack;
  player.x = stack.x;
  player.y = stack.y;
  player.vx = 0; player.vy = 0;
  return true;
}

/** Corn and feather pickups under the turkey's feet. Returns points gained. */
export function collectPickups(player, stage) {
  let points = 0;
  for (const c of stage.corn) {
    if (!c.got && Math.hypot(player.x - c.x, player.y - c.y) < PLAYER.radius + c.r) {
      c.got = true;
      points += 10;
    }
  }
  let feather = false;
  for (const f of stage.feathers) {
    if (!f.got && Math.hypot(player.x - f.x, player.y - f.y) < PLAYER.radius + f.r) {
      f.got = true;
      feather = true;
    }
  }
  return { points, feather };
}

/** True when the turkey reaches the glowing escape gate. */
export function atGate(player, stage) {
  const g = stage.gate;
  return player.x > g.x - g.w / 2 && Math.abs(player.y - g.y) < g.h / 2;
}

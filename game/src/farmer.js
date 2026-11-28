// Gobble Dash — the farmer: a real little AI, not a random walk.
// States: PATROL (walks waypoints) -> CHASE (sees the turkey) -> SEARCH
// (lost the trail, combs the last known spot) -> PATROL again.
// SUSPICIOUS is the half-second beat when something catches his eye.

import { FARMER, FIELD } from './config.js';

export const FARMER_STATE = {
  PATROL: 'patrol',
  SUSPICIOUS: 'suspicious',
  CHASE: 'chase',
  SEARCH: 'search',
};

export function createFarmer(spawn, speedScale) {
  return {
    x: spawn.x, y: spawn.y,
    facing: 0, // radians, the direction his eyes look
    state: FARMER_STATE.PATROL,
    waypointIndex: 0,
    waypoints: [
      { x: 300, y: 160 }, { x: 900, y: 160 }, { x: 1000, y: 500 },
      { x: 640, y: 480 }, { x: 260, y: 500 }, { x: 420, y: 300 },
    ],
    lastSeen: null, // {x, y} where the turkey was last spotted
    unseenTime: 0,
    searchTime: 0,
    searchTarget: null,
    suspiciousTime: 0,
    speedScale,
    enraged: false,
    stepPhase: 0,
  };
}

function angleTo(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Line-of-sight: blocked by crates and haystacks the turkey hides behind. */
export function hasLineOfSight(from, to, stage) {
  for (const o of stage.obstacles) {
    if (segmentHitsRect(from, to, o)) return false;
  }
  for (const h of stage.haystacks) {
    if (segmentHitsCircle(from, to, h, h.r * 0.85)) return false;
  }
  return true;
}

function segmentHitsRect(a, b, rect) {
  // Slab test: does segment a->b cross the rectangle?
  const dx = b.x - a.x, dy = b.y - a.y;
  let tmin = 0, tmax = 1;
  for (const [p, q, lo, hi] of [
    [-dx, a.x, rect.x - rect.w / 2, rect.x + rect.w / 2],
    [dx, a.x, rect.x - rect.w / 2, rect.x + rect.w / 2],
    [-dy, a.y, rect.y - rect.h / 2, rect.y + rect.h / 2],
    [dy, a.y, rect.y - rect.h / 2, rect.y + rect.h / 2],
  ]) {
    if (Math.abs(p) < 1e-9) { if (q < lo || q > hi) return false; }
    else {
      let t1 = (lo - q) / p, t2 = (hi - q) / p;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }
  return true;
}

function segmentHitsCircle(a, b, c, r) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((c.x - a.x) * dx + (c.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = a.x + dx * t, py = a.y + dy * t;
  return Math.hypot(px - c.x, py - c.y) < r;
}

/** Can the farmer see the turkey right now? Hidden turkeys are invisible. */
export function canSeeTurkey(farmer, player, stage) {
  if (player.hidden) return false;
  const dist = Math.hypot(player.x - farmer.x, player.y - farmer.y);
  if (dist > FARMER.sightRange) return false;
  if (dist > 70) {
    const diff = Math.abs(angleDiff(angleTo(farmer, player), farmer.facing));
    if (diff > FARMER.sightHalfAngle) return false;
  }
  return hasLineOfSight(farmer, player, stage);
}

/** Hears a dashing turkey nearby even outside the vision cone. */
export function canHearTurkey(farmer, player) {
  if (player.hidden) return false;
  return player.dashTime > 0 && Math.hypot(player.x - farmer.x, player.y - farmer.y) < FARMER.hearRange;
}

function moveToward(farmer, target, speed, dt) {
  const dx = target.x - farmer.x, dy = target.y - farmer.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return true;
  const step = Math.min(d, speed * dt);
  farmer.x += (dx / d) * step;
  farmer.y += (dy / d) * step;
  farmer.facing = angleTo(farmer, target);
  farmer.stepPhase += dt * 9;
  return d - step < 6;
}

function chaseSpeed(farmer, player) {
  let speed = FARMER.chaseSpeed * farmer.speedScale;
  if (farmer.enraged) speed *= 1.22;
  if (player.x > FIELD.width / 2) speed += FARMER.cornerBonus; // corners the turkey near the gate
  return speed;
}

export function updateFarmer(farmer, player, stage, dt, events) {
  const seen = canSeeTurkey(farmer, player, stage);
  const heard = !seen && canHearTurkey(farmer, player);

  if (seen) {
    farmer.lastSeen = { x: player.x, y: player.y };
    farmer.unseenTime = 0;
    if (farmer.state !== FARMER_STATE.CHASE) {
      farmer.state = FARMER_STATE.CHASE;
      if (events.onSpotted) events.onSpotted();
    }
  } else if (farmer.state === FARMER_STATE.CHASE) {
    farmer.unseenTime += dt;
    if (farmer.unseenTime > FARMER.loseSightTime) {
      farmer.state = FARMER_STATE.SEARCH;
      farmer.searchTime = 4.5;
      farmer.searchTarget = farmer.lastSeen ? { ...farmer.lastSeen } : { x: farmer.x, y: farmer.y };
      if (events.onLostTrail) events.onLostTrail();
    }
  } else if (heard && farmer.state === FARMER_STATE.PATROL) {
    farmer.state = FARMER_STATE.SUSPICIOUS;
    farmer.suspiciousTime = 0.7;
    farmer.lastSeen = { x: player.x, y: player.y };
  }

  switch (farmer.state) {
    case FARMER_STATE.PATROL: {
      const target = farmer.waypoints[farmer.waypointIndex];
      if (moveToward(farmer, target, FARMER.patrolSpeed * farmer.speedScale, dt)) {
        farmer.waypointIndex = (farmer.waypointIndex + 1) % farmer.waypoints.length;
      }
      break;
    }
    case FARMER_STATE.SUSPICIOUS: {
      farmer.suspiciousTime -= dt;
      if (farmer.lastSeen) farmer.facing = angleTo(farmer, farmer.lastSeen);
      if (farmer.suspiciousTime <= 0) {
        farmer.state = FARMER_STATE.SEARCH;
        farmer.searchTime = 4.5;
        farmer.searchTarget = farmer.lastSeen ? { ...farmer.lastSeen } : { x: farmer.x, y: farmer.y };
      }
      break;
    }
    case FARMER_STATE.CHASE: {
      const target = farmer.lastSeen || { x: player.x, y: player.y };
      moveToward(farmer, target, chaseSpeed(farmer, player), dt);
      break;
    }
    case FARMER_STATE.SEARCH: {
      farmer.searchTime -= dt;
      if (farmer.searchTarget) {
        const arrived = moveToward(farmer, farmer.searchTarget, FARMER.searchSpeed * farmer.speedScale, dt);
        if (arrived) {
          // Comb the area: pick a nearby spot to check next.
          const a = Math.random() * Math.PI * 2;
          const r = 60 + Math.random() * 90;
          farmer.searchTarget = {
            x: Math.max(80, Math.min(FIELD.width - 80, farmer.lastSeen.x + Math.cos(a) * r)),
            y: Math.max(120, Math.min(640, farmer.lastSeen.y + Math.sin(a) * r)),
          };
        }
      }
      if (farmer.searchTime <= 0) {
        farmer.state = FARMER_STATE.PATROL;
        farmer.searchTarget = null;
      }
      break;
    }
  }

  // Keep him in the yard and out of the crates.
  farmer.x = Math.max(40, Math.min(FIELD.width - 40, farmer.x));
  farmer.y = Math.max(84, Math.min(660, farmer.y));
  for (const o of stage.obstacles) {
    const cx = Math.max(o.x - o.w / 2, Math.min(farmer.x, o.x + o.w / 2));
    const cy = Math.max(o.y - o.h / 2, Math.min(farmer.y, o.y + o.h / 2));
    const dx = farmer.x - cx, dy = farmer.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < FARMER.radius && d > 0.001) {
      farmer.x = cx + (dx / d) * FARMER.radius;
      farmer.y = cy + (dy / d) * FARMER.radius;
    }
  }

  return farmer.state;
}

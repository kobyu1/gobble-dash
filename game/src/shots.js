// Gobble Dash — deterministic screenshot scenes. ?shot=start|play|hide|end
// &seed=N renders a fixed scene so screenshots are reproducible: the title
// screen, a mid-chase moment, the turkey hidden in a haystack while the
// farmer searches, and the escaped end screen.

import { buildStage } from './world.js';
import { createPlayer } from './player.js';
import { createFarmer, FARMER_STATE } from './farmer.js';
import { STAGES, LIVES } from './config.js';

/** Builds a ready-to-draw game object for the requested shot. */
export function buildShotScene(shot, seed) {
  const base = {
    score: 0, lives: LIVES, best: 0, time: 0, flash: 0,
    cornEaten: 0, stageIndex: 0, endKind: null, lastStageBonus: 0,
    titleButton: null, stageButton: null, endButton: null,
  };

  if (shot === 'start') {
    return { ...base, mode: 'title', stage: buildStage(0, seed), player: createPlayer({ x: 90, y: 360 }), farmer: createFarmer({ x: 640, y: 160 }, 1) };
  }

  if (shot === 'play') {
    const stage = buildStage(1, seed);
    const player = createPlayer({ x: 700, y: 420 });
    player.dashCooldown = 1.2;
    const farmer = createFarmer({ x: 620, y: 330 }, 1.12);
    farmer.state = FARMER_STATE.CHASE;
    farmer.lastSeen = { x: 700, y: 420 };
    farmer.facing = Math.atan2(420 - 330, 700 - 620);
    stage.timeLeft = 48;
    stage.corn[0].got = true;
    stage.corn[1].got = true;
    return { ...base, mode: 'playing', score: 130, lives: 2, cornEaten: 2, stageIndex: 1, stage, player, farmer, nearHaystack: null };
  }

  if (shot === 'hide') {
    const stage = buildStage(0, seed);
    const stack = stage.haystacks[0];
    const player = createPlayer({ x: stack.x, y: stack.y });
    player.hidden = true;
    player.hideStack = stack;
    const farmer = createFarmer({ x: stack.x + 150, y: stack.y - 60 }, 1);
    farmer.state = FARMER_STATE.SEARCH;
    farmer.lastSeen = { x: stack.x + 40, y: stack.y + 20 };
    farmer.searchTarget = { x: stack.x, y: stack.y };
    farmer.facing = Math.atan2(stack.y - farmer.y, stack.x - farmer.x);
    stage.timeLeft = 61;
    return { ...base, mode: 'playing', score: 90, lives: 3, cornEaten: 1, stageIndex: 0, stage, player, farmer, nearHaystack: null };
  }

  // 'end'
  const stage = buildStage(2, seed);
  const player = createPlayer({ x: 1150, y: 360 });
  const farmer = createFarmer({ x: 900, y: 300 }, 1.24);
  stage.timeLeft = 12;
  return { ...base, mode: 'end', score: 740, lives: 2, best: 740, cornEaten: 14, stageIndex: 2, endKind: 'escaped', stage, player, farmer, nearHaystack: null };
}

export function shotTitle(shot) {
  return { start: 'Gobble Dash — title screen', play: 'Gobble Dash — mid-chase', hide: 'Gobble Dash — hiding in the hay', end: 'Gobble Dash — escaped!' }[shot] || 'Gobble Dash';
}

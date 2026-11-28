// Gobble Dash — entry point: the game loop, the state machine (title,
// playing, stage clear, end), collisions, scoring and the HUD wiring.
// Run it with ?shot=start|play|hide|end&seed=N for a fixed screenshot scene.

import { FIELD, STEP, LIVES, STAGES, STAGE_TIME, STAGE_BONUS, GATE_BONUS_PER_SECOND, BEST_KEY, FARMER } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { buildStage } from './world.js';
import { createPlayer, resetPlayer, updatePlayer, tryHide, collectPickups, atGate, nearestHaystack } from './player.js';
import { createFarmer, updateFarmer, FARMER_STATE } from './farmer.js';
import { updateHazards, hazardHit, knockback } from './hazards.js';
import { drawWorld, drawHud, drawTitle, drawStageClear, drawEnd, drawPaused } from './render.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const input = createInput(canvas);
const audio = createAudio();

function loadBest() {
  try { return Number(window.localStorage.getItem(BEST_KEY) || '0') || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private mode */ }
}

function newGame() {
  const stage = buildStage(0, seed);
  return {
    mode: 'playing',
    stageIndex: 0,
    stage,
    player: createPlayer(stage.spawn),
    farmer: createFarmer(stage.farmerSpawn, STAGES[0].farmerSpeed),
    score: 0,
    lives: LIVES,
    best: loadBest(),
    time: 0,
    flash: 0,
    cornEaten: 0,
    endKind: null,
    lastStageBonus: 0,
    nearHaystack: null,
    titleButton: null,
    stageButton: null,
    endButton: null,
    caughtFlash: 0,
  };
}

let game;
if (shot) {
  game = buildShotScene(shot, seed);
  game.best = Math.max(game.best, loadBest());
  game.time = 1.2; // let the scene settle (leaf drift, glow pulse)
} else {
  game = {
    mode: 'title',
    stage: buildStage(0, seed),
    player: createPlayer({ x: 90, y: 360 }),
    farmer: createFarmer({ x: 640, y: 160 }, 1),
    score: 0, lives: LIVES, best: loadBest(), time: 0, flash: 0,
    cornEaten: 0, stageIndex: 0, endKind: null, lastStageBonus: 0,
    nearHaystack: null, titleButton: null, stageButton: null, endButton: null,
  };
}

function startStage(index) {
  const stage = buildStage(index, seed + index * 13);
  game.stageIndex = index;
  game.stage = stage;
  game.player = createPlayer(stage.spawn);
  game.farmer = createFarmer(stage.farmerSpawn, STAGES[index].farmerSpeed);
  game.mode = 'playing';
  game.nearHaystack = null;
  audio.startMusic();
}

function endGame(kind) {
  game.mode = 'end';
  game.endKind = kind;
  if (game.score > game.best) {
    game.best = game.score;
    saveBest(game.best);
  }
  audio.stopMusic();
  if (kind === 'escaped') audio.escaped();
  else audio.caught();
}

function loseLife(cause) {
  game.lives -= 1;
  game.flash = 1;
  audio.hurt();
  if (game.lives <= 0) {
    endGame('caught');
    return;
  }
  if (cause === 'farmer') {
    // Caught by the farmer: back to the start of the stage, farmer resets too.
    resetPlayer(game.player, game.stage.spawn);
    game.farmer = createFarmer(game.stage.farmerSpawn, STAGES[game.stageIndex].farmerSpeed);
  }
}

function update(dt) {
  game.time += dt;
  if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 2);

  if (game.mode === 'title') {
    const click = input.mouseClick();
    if (click && game.titleButton && pointIn(click, game.titleButton)) {
      audio.unlock();
      audio.click();
      const fresh = newGame();
      Object.assign(game, fresh);
      audio.startMusic();
    } else if (input.consume('Enter') || input.consume(' ')) {
      audio.unlock();
      const fresh = newGame();
      Object.assign(game, fresh);
      audio.startMusic();
    }
    return;
  }

  if (game.mode === 'stageclear') {
    const click = input.mouseClick();
    if ((click && game.stageButton && pointIn(click, game.stageButton)) || input.consume('Enter')) {
      audio.click();
      startStage(game.stageIndex + 1);
    }
    return;
  }

  if (game.mode === 'end') {
    const click = input.mouseClick();
    if ((click && game.endButton && pointIn(click, game.endButton)) || input.consume('r') || input.consume('R') || input.consume('Enter')) {
      audio.click();
      const fresh = newGame();
      Object.assign(game, fresh);
      audio.startMusic();
    }
    return;
  }

  if (game.mode !== 'playing') return;
  if (input.isPaused()) return;

  const stage = game.stage;
  stage.timeLeft -= dt;
  if (stage.timeLeft <= 0 && !game.farmer.enraged) {
    game.farmer.enraged = true;
    status('Time is up — the farmer is furious and faster now!');
  }

  updateHazards(stage, game.time, dt);

  const wasHidden = game.player.hidden;
  updatePlayer(game.player, input, stage, dt, () => audio.dash());
  if (input.hidePressed()) {
    if (tryHide(game.player, stage)) {
      audio.hide();
      game.farmer.state = FARMER_STATE.SEARCH;
      game.farmer.searchTime = 4.5;
      game.farmer.searchTarget = game.farmer.lastSeen ? { ...game.farmer.lastSeen } : { x: game.player.x, y: game.player.y };
      status('Hidden in the haystack — the farmer lost your trail.');
    }
  }
  if (wasHidden && !game.player.hidden) {
    // Slipping out of the hay makes a rustle the farmer can hear nearby.
    if (Math.hypot(game.player.x - game.farmer.x, game.player.y - game.farmer.y) < 220) {
      game.farmer.state = FARMER_STATE.SUSPICIOUS;
      game.farmer.suspiciousTime = 0.7;
      game.farmer.lastSeen = { x: game.player.x, y: game.player.y };
    }
  }
  game.nearHaystack = game.player.hidden ? null : nearestHaystack(game.player, stage.haystacks);

  updateFarmer(game.farmer, game.player, stage, dt, {
    onSpotted() {
      audio.spotted();
      game.flash = 0.8;
      status('Spotted! The farmer is chasing you!');
    },
    onLostTrail() {
      audio.lostTrail();
      status('The farmer lost your trail and is searching nearby.');
    },
  });

  // Caught by the farmer?
  if (!game.player.hidden && game.player.invulnerable <= 0 &&
      Math.hypot(game.player.x - game.farmer.x, game.player.y - game.farmer.y) < FARMER.catchRadius + 12) {
    loseLife('farmer');
    if (game.mode !== 'playing') return;
    status('Caught by the farmer! A life lost.');
    return;
  }

  // Oven or carving knife?
  const hit = hazardHit(game.player, stage, game.time);
  if (hit) {
    knockback(game.player, stage, hit, game.time);
    loseLife(hit);
    if (game.mode !== 'playing') return;
    status(hit === 'oven' ? 'Ouch — the oven burned you!' : 'Ouch — a carving knife nicked you!');
    return;
  }

  // Pickups.
  const got = collectPickups(game.player, stage);
  if (got.points > 0) {
    game.score += got.points;
    game.cornEaten += 1;
    audio.corn();
    if (game.cornEaten % 5 === 0) audio.gobble();
  }
  if (got.feather) {
    game.lives = Math.min(3, game.lives + 1);
    audio.feather();
    status('Feather found — an extra life!');
  }

  // Reached the gate?
  if (atGate(game.player, stage)) {
    const timeBonus = Math.max(0, Math.floor(stage.timeLeft)) * GATE_BONUS_PER_SECOND;
    game.lastStageBonus = STAGE_BONUS + timeBonus;
    game.score += game.lastStageBonus;
    audio.escaped();
    if (game.stageIndex >= STAGES.length - 1) {
      endGame('escaped');
    } else {
      game.mode = 'stageclear';
      audio.stopMusic();
    }
  }

  if (input.consume('m') || input.consume('M')) audio.toggleMute();
}

function pointIn(p, rect) {
  return p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}

function status(text) {
  if (statusEl) statusEl.textContent = text;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
}
window.addEventListener('resize', resize);
resize();

function draw() {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#241608';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);

  const mouse = input.mousePos();
  if (game.mode === 'title') drawTitle(ctx, game, mouse);
  else if (game.mode === 'stageclear') { drawWorld(ctx, game, game.time); drawStageClear(ctx, game, mouse); }
  else if (game.mode === 'end') drawEnd(ctx, game, mouse);
  else {
    drawWorld(ctx, game, game.time);
    drawHud(ctx, game);
    if (input.isPaused()) drawPaused(ctx);
  }
}

// Tiny read-only hook for automated play-testing (and nothing else): the
// page's own scripts never use it, and it changes no game behaviour.
window.GOBBLE_DASH = {
  getState: () => ({
    mode: game.mode,
    score: game.score,
    lives: game.lives,
    x: game.player.x,
    y: game.player.y,
    hidden: game.player.hidden,
    dashCooldown: game.player.dashCooldown,
    farmerState: game.farmer.state,
    haystacks: game.stage.haystacks.map((h) => ({ x: h.x, y: h.y })),
    gate: { x: game.stage.gate.x, y: game.stage.gate.y },
    stageIndex: game.stageIndex,
  }),
};

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shot) {
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP && steps < 5) {
      update(STEP);
      accumulator -= STEP;
      steps++;
    }
    if (steps === 5) accumulator = 0;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Gobble Dash — all canvas drawing: the farmyard, barn and kitchen, the
// turkey and the farmer (drawn in code, no borrowed images), the HUD, and
// the title and end screens. Nothing here touches game state.

import { FIELD, PALETTES, COLORS, FONT } from './config.js';
import { FARMER_STATE } from './farmer.js';
import { knifePosition } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBackground(ctx, paletteKey, time) {
  const p = PALETTES[paletteKey];
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, p.skyTop);
  grad.addColorStop(0.55, p.skyBottom);
  grad.addColorStop(0.55, p.ground);
  grad.addColorStop(1, p.groundDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Low autumn sun and drifting leaves.
  ctx.fillStyle = '#fff0b0';
  ellipse(ctx, 1120, 70, 46, 46);
  ctx.fillStyle = 'rgba(255, 240, 176, 0.25)';
  ellipse(ctx, 1120, 70, 70, 70);
  ctx.fillStyle = 'rgba(180, 90, 30, 0.5)';
  for (let i = 0; i < 7; i++) {
    const lx = ((i * 173 + time * 12) % 1300) - 10;
    const ly = 40 + ((i * 97) % 300) + Math.sin(time + i) * 8;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(i + time * 0.3);
    ctx.fillRect(-5, -2, 10, 4);
    ctx.restore();
  }

  // Horizon fence.
  ctx.fillStyle = p.fence;
  ctx.fillRect(0, 372, FIELD.width, 8);
  for (let x = 20; x < FIELD.width; x += 90) ctx.fillRect(x, 348, 10, 40);

  // Ground speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 331) % FIELD.width;
    const sy = 400 + ((i * 197) % 260);
    ellipse(ctx, sx, sy, 14, 5);
  }

  if (paletteKey === 'kitchen') {
    // Tiled kitchen floor band and a hanging pot rack silhouette.
    ctx.fillStyle = 'rgba(255, 235, 200, 0.16)';
    for (let x = 0; x < FIELD.width; x += 64) ctx.fillRect(x, 420, 2, 240);
    ctx.fillStyle = '#4a2e1a';
    ctx.fillRect(180, 96, 220, 10);
    // Hanging copper pots, drawn as little pots with a rim and a hook.
    for (const px of [230, 330]) {
      ctx.fillStyle = '#b0703f';
      ctx.beginPath(); ctx.moveTo(px - 24, 118); ctx.lineTo(px + 24, 118);
      ctx.lineTo(px + 18, 148); ctx.lineTo(px - 18, 148); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a4e26';
      ctx.fillRect(px - 26, 114, 52, 6);
      ctx.fillStyle = '#e8c25a';
      ellipse(ctx, px, 118, 10, 3);
    }
  }
  if (paletteKey === 'barn') {
    // Barn planks on the back wall.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = 0; x < FIELD.width; x += 110) ctx.fillRect(x, 0, 4, 372);
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(60, 120, 130, 150);
    ctx.fillStyle = '#5d3a1a';
    ctx.fillRect(60, 120, 130, 12);
  }
}

function drawHaystack(ctx, h, hidden) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, 0, 30, h.r + 6, 12);
  ctx.fillStyle = COLORS.hayDark;
  ellipse(ctx, 0, 0, h.r, h.r * 0.72);
  ctx.fillStyle = COLORS.hay;
  ellipse(ctx, -4, -6, h.r - 8, h.r * 0.62);
  // Straw strokes.
  ctx.strokeStyle = '#a87f22';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 11, -h.r * 0.55);
    ctx.quadraticCurveTo(i * 13, 0, i * 10, h.r * 0.5);
    ctx.stroke();
  }
  if (hidden) {
    // Two little eyes and a beak peeking out of the hay.
    ctx.fillStyle = '#fff';
    ellipse(ctx, -8, -4, 5, 6);
    ellipse(ctx, 8, -4, 5, 6);
    ctx.fillStyle = '#222';
    ellipse(ctx, -8, -4, 2.5, 3);
    ellipse(ctx, 8, -4, 2.5, 3);
    ctx.fillStyle = COLORS.beak;
    ctx.beginPath();
    ctx.moveTo(0, 2); ctx.lineTo(-6, 8); ctx.lineTo(6, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCorn(ctx, c, time) {
  if (c.got) return;
  const bob = Math.sin(time * 3 + c.bob) * 3;
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(ctx, 0, 12, 14, 5);
  ctx.fillStyle = COLORS.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-10, 8); ctx.lineTo(-18, 16); ctx.lineTo(-4, 14);
  ctx.moveTo(10, 8); ctx.lineTo(18, 16); ctx.lineTo(4, 14);
  ctx.fill();
  ctx.fillStyle = COLORS.corn;
  ellipse(ctx, 0, 0, 10, 14);
  ctx.fillStyle = '#d9a92e';
  for (let i = -1; i <= 1; i++) { ctx.fillRect(i * 5 - 1, -10, 2, 20); }
  ctx.restore();
}

function drawFeather(ctx, f, time) {
  if (f.got) return;
  const bob = Math.sin(time * 2.5 + f.x) * 4;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.rotate(Math.sin(time * 1.5 + f.x) * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(ctx, 0, 12, 12, 4);
  ctx.fillStyle = COLORS.feather;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 14, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8a888';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(3, 12); ctx.stroke();
  ctx.restore();
}

function drawOven(ctx, oven) {
  ctx.save();
  ctx.translate(oven.x, oven.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, -oven.w / 2, -oven.h / 2 + 8, oven.w, oven.h, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.ovenBody;
  roundRect(ctx, -oven.w / 2, -oven.h / 2, oven.w, oven.h, 8);
  ctx.fill();
  // Glowing door.
  const glow = ctx.createRadialGradient(0, 4, 4, 0, 4, 46);
  glow.addColorStop(0, `rgba(255, 122, 47, ${0.55 + oven.heat * 0.45})`);
  glow.addColorStop(1, 'rgba(255, 122, 47, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-52, -40, 104, 80);
  ctx.fillStyle = '#1c1e22';
  roundRect(ctx, -30, -14, 60, 34, 6);
  ctx.fill();
  ctx.fillStyle = `rgba(255, ${120 + Math.floor(oven.heat * 80)}, 40, 0.95)`;
  roundRect(ctx, -24, -8, 48, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(-34, -oven.h / 2 + 6, 68, 6);
  // Warning sign.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(0, -oven.h / 2 - 22); ctx.lineTo(12, -oven.h / 2 - 2); ctx.lineTo(-12, -oven.h / 2 - 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.font = 'bold 12px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, -oven.h / 2 - 6);
  ctx.restore();
}

function drawKnife(ctx, knife, time) {
  const p = knifePosition(knife, time);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(knife.horizontal ? 0 : Math.PI / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ellipse(ctx, 0, 16, 26, 6);
  // Blade.
  ctx.fillStyle = COLORS.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-26, -6); ctx.lineTo(14, -6); ctx.lineTo(28, 0); ctx.lineTo(14, 6); ctx.lineTo(-26, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(-22, -4, 30, 2);
  // Handle.
  ctx.fillStyle = COLORS.knifeHandle;
  roundRect(ctx, -44, -7, 20, 14, 5);
  ctx.fill();
  ctx.fillStyle = '#d9b23c';
  ctx.fillRect(-27, -7, 3, 14);
  ctx.restore();
}

function drawGate(ctx, gate, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.save();
  ctx.translate(gate.x, gate.y);
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 110);
  glow.addColorStop(0, `rgba(143, 227, 136, ${0.35 + pulse * 0.3})`);
  glow.addColorStop(1, 'rgba(143, 227, 136, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-110, -110, 220, 220);
  ctx.fillStyle = COLORS.gate;
  roundRect(ctx, -gate.w / 2, -gate.h / 2, gate.w, gate.h, 10);
  ctx.fill();
  ctx.fillStyle = '#3d7a34';
  for (let y = -gate.h / 2 + 12; y < gate.h / 2; y += 22) ctx.fillRect(-gate.w / 2, y, gate.w, 4);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', 0, -gate.h / 2 - 12);
  ctx.font = 'bold 22px ' + FONT;
  ctx.fillText('>', 0, 8);
  ctx.restore();
}

function drawObstacle(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  roundRect(ctx, -o.w / 2, -o.h / 2 + 6, o.w, o.h, 6);
  ctx.fill();
  ctx.fillStyle = '#9c6a35';
  roundRect(ctx, -o.w / 2, -o.h / 2, o.w, o.h, 6);
  ctx.fill();
  ctx.strokeStyle = '#7a4e22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-o.w / 2 + 6, -o.h / 2 + 6);
  ctx.lineTo(o.w / 2 - 6, o.h / 2 - 6);
  ctx.moveTo(o.w / 2 - 6, -o.h / 2 + 6);
  ctx.lineTo(-o.w / 2 + 6, o.h / 2 - 6);
  ctx.stroke();
  ctx.restore();
}

/** The turkey, drawn in code: fanned tail, brown body, red wattle. */
export function drawTurkey(ctx, player, time) {
  if (player.hidden) return; // the haystack draws the peeking eyes instead
  const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (blink) ctx.globalAlpha = 0.35;
  const bob = player.moving ? Math.sin(player.bobPhase) * 2 : Math.sin(time * 2) * 1;
  const f = player.facing;

  // Dash trail puffs.
  for (const puff of player.dashTrail) {
    ctx.fillStyle = `rgba(245, 239, 224, ${puff.life})`;
    ellipse(ctx, (puff.x - player.x) * 0.4, (puff.y - player.y) * 0.4, 10, 7);
  }

  // Fanned tail behind the body.
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(f * i * 0.32 - (f < 0 ? Math.PI : 0) + (f < 0 ? 0 : 0));
    ctx.translate(f * -16, 0);
    ctx.rotate(i * 0.35);
    ctx.fillStyle = COLORS.turkeyTail[(i + 2) % 3];
    ctx.beginPath();
    ctx.ellipse(-14, -6 - Math.abs(i) * 2, 16, 9, -0.5 * (i >= 0 ? 1 : -1), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = COLORS.turkeyBody;
  ellipse(ctx, 0, bob, 22, 18);
  ctx.fillStyle = COLORS.turkeyDark;
  ellipse(ctx, -4, bob + 4, 14, 10);

  // Head and neck.
  ctx.fillStyle = COLORS.turkeyBody;
  ctx.fillRect(f * 12 - 3, -18 + bob, 7, 20);
  ctx.fillStyle = COLORS.turkeyHead;
  ellipse(ctx, f * 16, -20 + bob, 9, 10);
  ctx.fillStyle = COLORS.beak;
  ctx.beginPath();
  ctx.moveTo(f * 22, -21 + bob); ctx.lineTo(f * 30, -18 + bob); ctx.lineTo(f * 22, -15 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.wattle;
  ellipse(ctx, f * 20, -11 + bob, 3, 6);
  ctx.fillStyle = '#222';
  ellipse(ctx, f * 18, -22 + bob, 2, 2.5);

  // Little running feet.
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 3;
  const step = player.moving ? Math.sin(player.bobPhase) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, 16 + bob); ctx.lineTo(-6 + step, 24);
  ctx.moveTo(6, 16 + bob); ctx.lineTo(6 - step, 24);
  ctx.stroke();
  ctx.restore();
}

/** The farmer, drawn in code: straw hat, blue shirt, overalls, boots. */
export function drawFarmer(ctx, farmer, time) {
  const walk = Math.sin(farmer.stepPhase) * 3;
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ellipse(ctx, 0, 26, 26, 8);

  // Vision cone, faint, so the player can read what he can see.
  if (farmer.state !== FARMER_STATE.CHASE) {
    ctx.save();
    ctx.rotate(farmer.facing);
    ctx.fillStyle = farmer.state === FARMER_STATE.SEARCH
      ? 'rgba(255, 200, 60, 0.10)' : 'rgba(255, 220, 120, 0.08)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 330, -0.62, 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Legs and boots.
  ctx.fillStyle = farmer.state === FARMER_STATE.CHASE ? '#7a2a1a' : COLORS.farmerOveralls;
  ctx.fillRect(-12, 4 + walk * 0.4, 9, 20);
  ctx.fillRect(3, 4 - walk * 0.4, 9, 20);
  ctx.fillStyle = '#3a2410';
  ctx.fillRect(-13, 22 + walk * 0.4, 11, 6);
  ctx.fillRect(2, 22 - walk * 0.4, 11, 6);

  // Body: shirt and overalls.
  ctx.fillStyle = COLORS.farmerShirt;
  roundRect(ctx, -18, -12, 36, 24, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.farmerOveralls;
  ctx.fillRect(-14, 2, 28, 12);
  ctx.fillRect(-14, -12, 6, 18);
  ctx.fillRect(8, -12, 6, 18);

  // Arms: one pointing when chasing.
  ctx.strokeStyle = COLORS.farmerShirt;
  ctx.lineWidth = 7;
  ctx.beginPath();
  if (farmer.state === FARMER_STATE.CHASE) {
    ctx.moveTo(0, -4);
    ctx.lineTo(Math.cos(farmer.facing) * 26, Math.sin(farmer.facing) * 26 - 4);
  } else {
    ctx.moveTo(-16, -6); ctx.lineTo(-24, 8 + walk);
    ctx.moveTo(16, -6); ctx.lineTo(24, 8 - walk);
  }
  ctx.stroke();

  // Head, nose, moustache, straw hat.
  ctx.fillStyle = COLORS.farmerSkin;
  ellipse(ctx, 0, -22, 13, 13);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(-8, -18, 16, 4); // moustache
  ctx.fillStyle = '#222';
  const lookX = Math.cos(farmer.facing) * 3;
  ellipse(ctx, -5 + lookX, -24, 1.8, 2.2);
  ellipse(ctx, 5 + lookX, -24, 1.8, 2.2);
  ctx.fillStyle = COLORS.farmerHat;
  ellipse(ctx, 0, -30, 20, 6);
  ellipse(ctx, 0, -33, 11, 7);
  ctx.fillStyle = '#b8932a';
  ctx.fillRect(-11, -34, 22, 3);

  // Alert mark above his head.
  if (farmer.state === FARMER_STATE.CHASE) {
    ctx.fillStyle = '#ff5340';
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -52 - Math.sin(time * 8) * 3);
  } else if (farmer.state === FARMER_STATE.SEARCH || farmer.state === FARMER_STATE.SUSPICIOUS) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, -52);
  }
  ctx.restore();
}

export function drawWorld(ctx, game, time) {
  const stage = game.stage;
  drawBackground(ctx, stage.def.palette, time);
  for (const o of stage.obstacles) drawObstacle(ctx, o);
  drawGate(ctx, stage.gate, time);
  for (const h of stage.haystacks) {
    const hiddenHere = game.player.hidden && game.player.hideStack === h;
    drawHaystack(ctx, h, hiddenHere);
  }
  for (const c of stage.corn) drawCorn(ctx, c, time);
  for (const f of stage.feathers) drawFeather(ctx, f, time);
  for (const oven of stage.ovens) drawOven(ctx, oven);
  for (const knife of stage.knives) drawKnife(ctx, knife, time);
  drawFarmer(ctx, game.farmer, time);
  drawTurkey(ctx, game.player, time);

  // "Hide here" hint when the turkey is close to a haystack.
  if (!game.player.hidden && game.nearHaystack) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Press E to hide!', game.player.x, game.player.y - 42);
  }
}

export function drawHud(ctx, game) {
  const stage = game.stage;
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, 12, 10, 560, 58, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 20px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${game.score}`, 26, 34);
  ctx.fillText(stage.def.name, 26, 58);
  ctx.font = '16px ' + FONT;
  ctx.fillText(`Lives ${'♥'.repeat(game.lives)}${'♡'.repeat(Math.max(0, 3 - game.lives))}`, 300, 34);
  const t = Math.max(0, Math.ceil(stage.timeLeft));
  ctx.fillStyle = t <= 10 ? '#ff8a70' : COLORS.hudText;
  ctx.fillText(`Time ${t}s`, 300, 58);

  // Dash cooldown bar.
  ctx.fillStyle = COLORS.hudBg;
  roundRect(ctx, 12, 76, 260, 26, 8);
  ctx.fill();
  const frac = game.player.dashCooldown <= 0 ? 1 : 1 - game.player.dashCooldown / 3;
  ctx.fillStyle = frac >= 1 ? '#8fe388' : '#f2c94c';
  roundRect(ctx, 16, 80, 252 * frac, 18, 6);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillText(frac >= 1 ? 'DASH ready (Shift / Space)' : 'DASH recharging…', 22, 93);

  // Farmer alert state.
  const state = game.farmer.state;
  const label = state === 'chase' ? 'FARMER: CHASING!' : state === 'search' ? 'FARMER: SEARCHING…' : state === 'suspicious' ? 'FARMER: SUSPICIOUS' : 'FARMER: PATROLLING';
  ctx.fillStyle = state === 'chase' ? 'rgba(200, 40, 20, 0.85)' : 'rgba(40, 22, 8, 0.72)';
  roundRect(ctx, FIELD.width - 292, 10, 280, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(label, FIELD.width - 152, 33);
  if (game.player.hidden) {
    ctx.fillStyle = 'rgba(40, 90, 30, 0.85)';
    roundRect(ctx, FIELD.width - 292, 50, 280, 30, 10);
    ctx.fill();
    ctx.fillStyle = '#eaffea';
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('HIDDEN in the hay!', FIELD.width - 152, 70);
  }

  // Red edge flash while being chased.
  if (state === 'chase' && Math.floor(game.time * 4) % 2 === 0) {
    ctx.strokeStyle = 'rgba(255, 60, 40, 0.85)';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, FIELD.width - 10, FIELD.height - 10);
  }
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${game.flash * 0.35})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(30, 16, 6, 0.78)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8a33c';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
}

function menuButton(ctx, x, y, w, h, label, hover) {
  ctx.fillStyle = hover ? '#f2c94c' : '#e8a33c';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#3a2410';
  ctx.font = 'bold 22px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
  return { x, y, w, h };
}

export function drawTitle(ctx, game, mouse) {
  drawBackground(ctx, 'farmyard', game.time);
  // Big decorative turkey on the title screen.
  const decoy = { x: 640, y: 430, facing: 1, moving: false, bobPhase: 0, invulnerable: 0, dashTrail: [] };
  drawTurkey(ctx, decoy, game.time);

  panel(ctx, 290, 60, 700, 250);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('GOBBLE DASH', 640, 140);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('The turkey is NOT becoming Thanksgiving dinner.', 640, 185);
  ctx.font = '18px ' + FONT;
  ctx.fillText('Outrun the farmer. Dodge the oven and the carving knives.', 640, 220);
  ctx.fillText('Hide in the haystacks. Grab the corn. Reach the green EXIT gate.', 640, 250);
  ctx.fillStyle = '#f2c94c';
  ctx.font = 'bold 18px ' + FONT;
  ctx.fillText('WASD / Arrows — run    Shift / Space — Feather Burst dash', 640, 282);
  ctx.fillText('E — hide in a haystack    P — pause    M — mute', 640, 306);

  const hover = mouse.y > 560 && mouse.y < 616 && mouse.x > 490 && mouse.x < 790;
  game.titleButton = menuButton(ctx, 490, 560, 300, 56, '▶  START THE ESCAPE', hover);
  if (game.best > 0) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText(`Best score: ${game.best}`, 640, 650);
  }
}

export function drawStageClear(ctx, game, mouse) {
  panel(ctx, 340, 200, 600, 300);
  ctx.fillStyle = '#8fe388';
  ctx.font = 'bold 48px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('STAGE CLEAR!', 640, 280);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '22px ' + FONT;
  ctx.fillText(`Stage bonus +${game.lastStageBonus}`, 640, 330);
  ctx.fillText(`Score: ${game.score}`, 640, 366);
  const hover = mouse.y > 420 && mouse.y < 476 && mouse.x > 490 && mouse.x < 790;
  game.stageButton = menuButton(ctx, 490, 420, 300, 56, 'NEXT STAGE ▶', hover);
}

export function drawEnd(ctx, game, mouse) {
  drawBackground(ctx, game.stage ? game.stage.def.palette : 'farmyard', game.time);
  panel(ctx, 290, 130, 700, 360);
  const won = game.endKind === 'escaped';
  ctx.fillStyle = won ? '#8fe388' : '#ff8a70';
  ctx.font = 'bold 56px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'ESCAPED!' : 'CAUGHT!', 640, 220);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '22px ' + FONT;
  ctx.fillText(
    won
      ? 'The turkey slipped out the back door — Thanksgiving is cancelled!'
      : 'The farmer finally got his turkey. Better luck next Thanksgiving…',
    640, 270,
  );
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText(`Final score: ${game.score}    Corn eaten: ${game.cornEaten}`, 640, 320);
  ctx.font = '18px ' + FONT;
  ctx.fillText(`Best score: ${game.best}`, 640, 352);
  const hover = mouse.y > 400 && mouse.y < 456 && mouse.x > 490 && mouse.x < 790;
  game.endButton = menuButton(ctx, 490, 400, 300, 56, '↻  PLAY AGAIN  (R)', hover);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 10, 4, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 48px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', 640, 360);
  ctx.font = '20px ' + FONT;
  ctx.fillText('Press P to keep running', 640, 400);
}

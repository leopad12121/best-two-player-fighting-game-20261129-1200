// Ember Clash — everything the player sees: the lantern-yard arena, the two
// fighters drawn as procedural vector characters (no image assets), the HUD
// (health, meter, timer, round pips), hit sparks, damage numbers, banners
// and the menu / match-end screens. It only reads a Match snapshot.
import { STAGE, MATCH, PALETTE } from './config.js';
import { PHASE } from './combat.js';

const TAU = Math.PI * 2;

/** Round a rectangle path on `ctx`. */
function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Draw the night rooftop: gradient sky, moon, skyline, paper lanterns, floor. */
export function drawArena(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.floorY);
  sky.addColorStop(0, PALETTE.arena.skyTop);
  sky.addColorStop(0.55, PALETTE.arena.skyMid);
  sky.addColorStop(1, PALETTE.arena.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.floorY);

  // Moon with a soft halo.
  const moonX = 1080;
  const moonY = 110;
  const halo = ctx.createRadialGradient(moonX, moonY, 20, moonX, moonY, 130);
  halo.addColorStop(0, 'rgba(255,233,176,0.5)');
  halo.addColorStop(1, 'rgba(255,233,176,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 140, moonY - 140, 280, 280);
  ctx.fillStyle = PALETTE.arena.moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 52, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,178,110,0.55)';
  ctx.beginPath();
  ctx.arc(moonX - 16, moonY - 10, 10, 0, TAU);
  ctx.arc(moonX + 14, moonY + 16, 7, 0, TAU);
  ctx.fill();

  // Distant skyline, two layers so the stage has depth.
  drawSkyline(ctx, 0.45, '#2a1740', 150);
  drawSkyline(ctx, 0.75, '#1c0f2e', 260);

  // Paper lanterns strung across the top, swaying gently.
  drawLanternString(ctx, frame);

  // Wooden rooftop floor with planks and a painted centre circle.
  const floor = ctx.createLinearGradient(0, STAGE.floorY, 0, STAGE.height);
  floor.addColorStop(0, PALETTE.arena.floor);
  floor.addColorStop(1, '#2e1a10');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE.floorY, STAGE.width, STAGE.height - STAGE.floorY);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= STAGE.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, STAGE.floorY);
    ctx.lineTo(x - 30, STAGE.height);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.arena.floorLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, STAGE.floorY);
  ctx.lineTo(STAGE.width, STAGE.floorY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,180,90,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(640, STAGE.floorY + 52, 300, 26, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,180,90,0.16)';
  ctx.beginPath();
  ctx.ellipse(640, STAGE.floorY + 52, 210, 18, 0, 0, TAU);
  ctx.stroke();
}

function drawSkyline(ctx, depth, colour, baseY) {
  ctx.fillStyle = colour;
  let x = -40;
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  while (x < STAGE.width + 40) {
    const w = 50 + next() * 70;
    const h = (60 + next() * 130) * depth + 40;
    ctx.fillRect(x, baseY + 240 - h, w, h);
    ctx.fillStyle = 'rgba(255,214,140,0.5)';
    for (let wy = baseY + 250 - h + 12; wy < baseY + 230; wy += 22) {
      for (let wx = x + 8; wx < x + w - 8; wx += 18) {
        if (next() > 0.55) ctx.fillRect(wx, wy, 5, 7);
      }
    }
    ctx.fillStyle = colour;
    x += w + 14;
  }
}

function drawLanternString(ctx, frame) {
  ctx.strokeStyle = 'rgba(20,8,20,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.quadraticCurveTo(640, 90, STAGE.width, 26);
  ctx.stroke();
  for (let i = 0; i < 9; i += 1) {
    const t = (i + 0.5) / 9;
    const x = t * STAGE.width;
    const y = 30 + Math.sin(t * Math.PI) * 52;
    const sway = Math.sin(frame / 45 + i * 1.7) * 4;
    drawLantern(ctx, x + sway, y + 8, 15 + (i % 3) * 3, i % 2 === 0);
  }
}

function drawLantern(ctx, x, y, r, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? '#ff6a45' : '#ff8f5e';
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 1.15, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,20,10,0.7)';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(0, i * r * 0.5, r * 0.9, r * 0.28, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(-r * 0.35, -r * 1.15 - 5, r * 0.7, 5);
  ctx.fillRect(-r * 0.35, r * 1.15, r * 0.7, 5);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 3.2);
    glow.addColorStop(0, 'rgba(255,150,70,0.45)');
    glow.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-r * 3.2, -r * 3.2, r * 6.4, r * 6.4);
  }
  ctx.restore();
}

/**
 * Draw one fighter. The body is built from the pose: `pose` is the fighter's
 * current pose name, `moveFrame`/`move` drive the attack poses, `walkPhase`
 * animates the legs. `facing` flips the whole figure. The two fighters differ
 * in silhouette and palette: Kaze is short and fox-eared with a tail, Sable
 * is tall and lean with a crest plume.
 */
export function drawFighter(ctx, fighter, frame) {
  const { def } = fighter;
  const pal = def.palette;
  const x = fighter.x;
  const y = fighter.y;
  const dir = fighter.facing;
  const h = fighter.height;
  const crouch = fighter.pose === 'block' && fighter.state === 'block' && fighter.blockLow;
  const scaleY = fighter.pose === 'ko' ? 1 : crouch ? 0.78 : 1;
  const bob = fighter.pose === 'idle' ? Math.sin(frame / 28 + fighter.x) * 2 : 0;
  const walkPhase = (frame / 9) * Math.max(0.4, Math.abs(fighter.walkSpeed) / fighter.def.speed);

  ctx.save();
  ctx.translate(x, y);
  if (fighter.flash > 0) ctx.globalAlpha = 0.85;
  if (fighter.pose === 'ko') {
    // Fallen flat on the floor, head away from the winner.
    ctx.rotate(-dir * Math.PI * 0.48);
    ctx.translate(0, -h * 0.12);
  } else {
    ctx.scale(dir, scaleY);
    ctx.translate(0, -bob * 0.4);
  }
  drawShadow(ctx, fighter);

  const hipY = -h * 0.52;
  const shoulderY = -h * 0.82;
  const headY = -h * 0.94;
  const legSwing = fighter.pose === 'walk' ? Math.sin(walkPhase) * 14 : 0;
  const armSwing = fighter.pose === 'walk' ? Math.sin(walkPhase) * 10 : 0;

  // Legs.
  ctx.strokeStyle = pal.dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  if (fighter.pose === 'jump') {
    drawLimb(ctx, -6, hipY, -22, -h * 0.12);
    drawLimb(ctx, 6, hipY, 18, -h * 0.2);
  } else if (fighter.pose === 'sweep') {
    drawLimb(ctx, -4, hipY, -30, -6);
    drawLimb(ctx, 6, hipY, 34, -4);
  } else {
    drawLimb(ctx, -5, hipY, -8 + legSwing, -6);
    drawLimb(ctx, 5, hipY, 10 - legSwing, -6);
  }

  // Tail for Kaze, plume for Sable — the silhouette that tells them apart.
  if (def.id === 'kaze') {
    ctx.strokeStyle = pal.main;
    ctx.lineWidth = 12;
    const wag = Math.sin(frame / 20) * 8;
    ctx.beginPath();
    ctx.moveTo(-14, hipY + 6);
    ctx.quadraticCurveTo(-44, hipY - 10 + wag, -52, hipY - 34 + wag);
    ctx.stroke();
    ctx.strokeStyle = pal.light;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-46, hipY - 26 + wag);
    ctx.quadraticCurveTo(-50, hipY - 32 + wag, -52, hipY - 34 + wag);
    ctx.stroke();
  } else {
    ctx.strokeStyle = pal.light;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-2, headY - 8);
    ctx.quadraticCurveTo(-26, headY - 34, -44, headY - 30);
    ctx.stroke();
  }

  // Torso: a gi top with a belt, leaning into the pose.
  const lean = fighter.pose === 'jab' || fighter.pose === 'kick' ? 8
    : fighter.pose === 'uppercut' ? -6
    : fighter.pose === 'hit' ? -10
    : fighter.pose === 'block' ? -4 : 0;
  ctx.fillStyle = pal.main;
  ctx.beginPath();
  ctx.moveTo(-16, hipY + 4);
  ctx.quadraticCurveTo(-20 + lean, shoulderY + 10, -13 + lean, shoulderY);
  ctx.lineTo(13 + lean, shoulderY);
  ctx.quadraticCurveTo(20 + lean, shoulderY + 10, 16, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.dark;
  ctx.fillRect(-17, hipY - 2, 34, 8);
  ctx.fillStyle = pal.light;
  ctx.fillRect(-17, hipY - 2, 34, 3);

  // Head with ears (Kaze) or crest (Sable).
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(2 + lean * 0.4, headY, 15, 0, TAU);
  ctx.fill();
  ctx.fillStyle = pal.dark;
  ctx.beginPath();
  ctx.arc(8 + lean * 0.4, headY - 2, 2.4, 0, TAU);
  ctx.fill();
  if (def.id === 'kaze') {
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.moveTo(-8 + lean * 0.4, headY - 10);
    ctx.lineTo(-2 + lean * 0.4, headY - 28);
    ctx.lineTo(4 + lean * 0.4, headY - 11);
    ctx.closePath();
    ctx.moveTo(6 + lean * 0.4, headY - 11);
    ctx.lineTo(13 + lean * 0.4, headY - 27);
    ctx.lineTo(18 + lean * 0.4, headY - 9);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.moveTo(-10 + lean * 0.4, headY - 8);
    ctx.quadraticCurveTo(2, headY - 26, 16 + lean * 0.4, headY - 12);
    ctx.quadraticCurveTo(4, headY - 14, -10 + lean * 0.4, headY - 8);
    ctx.closePath();
    ctx.fill();
  }
  // Headband tails fluttering behind.
  ctx.strokeStyle = pal.light;
  ctx.lineWidth = 4;
  const flutter = Math.sin(frame / 12) * 5;
  ctx.beginPath();
  ctx.moveTo(-12, headY + 2);
  ctx.quadraticCurveTo(-30, headY + 6 + flutter, -40, headY + 14 + flutter);
  ctx.stroke();

  // Arms — the pose lives here: guard, jab extension, kick balance, uppercut.
  drawArms(ctx, fighter, shoulderY, armSwing, pal);
  ctx.restore();

  // Block shimmer, drawn unflipped so it always faces the attacker.
  if (fighter.pose === 'block') {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(159,216,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dir * 26, -h * 0.55, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(159,216,255,0.25)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(dir * 26, -h * 0.55, 34, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
    ctx.restore();
  }

  // Hit flash overlay.
  if (fighter.flash > 0) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.5, 34, h * 0.52, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function drawShadow(ctx, fighter) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 42, 8, 0, 0, TAU);
  ctx.fill();
}

function drawLimb(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawArms(ctx, fighter, shoulderY, armSwing, pal) {
  ctx.strokeStyle = pal.skin;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  const pose = fighter.pose;
  const moveFrame = fighter.moveFrame || 0;
  const extend = pose === 'jab' ? Math.min(1, Math.max(0, (moveFrame - 2) / 4)) : 0;
  const upper = pose === 'uppercut' ? Math.min(1, Math.max(0, (moveFrame - 6) / 5)) : 0;
  if (pose === 'jab') {
    drawLimb(ctx, 4, shoulderY + 4, 14 + extend * 44, shoulderY - 2 - extend * 6);
    drawLimb(ctx, -6, shoulderY + 6, -2, shoulderY + 22);
  } else if (pose === 'kick') {
    drawLimb(ctx, 4, shoulderY + 4, 18, shoulderY + 16);
    drawLimb(ctx, -6, shoulderY + 6, -16, shoulderY + 20);
  } else if (pose === 'uppercut') {
    drawLimb(ctx, 4, shoulderY + 4, 16 + upper * 6, shoulderY - 26 - upper * 26);
    drawLimb(ctx, -6, shoulderY + 6, -14, shoulderY + 20);
  } else if (pose === 'sweep') {
    drawLimb(ctx, 4, shoulderY + 4, 22, shoulderY + 26);
    drawLimb(ctx, -6, shoulderY + 6, -20, shoulderY + 18);
  } else if (pose === 'fireball') {
    const push = Math.min(1, Math.max(0, (moveFrame - 8) / 6));
    drawLimb(ctx, 4, shoulderY + 4, 16 + push * 30, shoulderY - 4);
    drawLimb(ctx, -6, shoulderY + 6, 12 + push * 26, shoulderY + 8);
  } else if (pose === 'hit') {
    drawLimb(ctx, 4, shoulderY + 4, 20, shoulderY - 14);
    drawLimb(ctx, -6, shoulderY + 6, -18, shoulderY - 10);
  } else if (pose === 'block') {
    drawLimb(ctx, 4, shoulderY + 4, 20, shoulderY - 6);
    drawLimb(ctx, -6, shoulderY + 6, 16, shoulderY + 16);
  } else if (pose === 'win') {
    drawLimb(ctx, 4, shoulderY + 4, 22, shoulderY - 30);
    drawLimb(ctx, -6, shoulderY + 6, -18, shoulderY - 26);
  } else {
    drawLimb(ctx, 4, shoulderY + 4, 14 + armSwing, shoulderY + 20);
    drawLimb(ctx, -6, shoulderY + 6, -12 - armSwing, shoulderY + 20);
  }
  // Gloves.
  ctx.fillStyle = pal.dark;
}

/** A fireball: glowing core, trailing embers, drawn in the owner's colour. */
export function drawProjectile(ctx, projectile, frame) {
  const { x, y, radius, colour } = projectile;
  const flicker = 1 + Math.sin(frame / 3 + x / 40) * 0.12;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius * 2.2 * flicker);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.35, colour);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.2 * flicker, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.55, 0, TAU);
  ctx.fill();
}

/** Sparks, embers and floating damage numbers. */
export function drawEffects(ctx, snapshot) {
  for (const particle of snapshot.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const floater of snapshot.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life / floater.maxLife);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillStyle = floater.colour;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

/** Health bars, names, timer, round pips and meters. */
export function drawHud(ctx, snapshot) {
  const [a, b] = snapshot.fighters;
  drawHealthBar(ctx, 40, 26, 480, 26, a, false);
  drawHealthBar(ctx, 760, 26, 480, 26, b, true);
  // Timer in the centre.
  ctx.fillStyle = '#241028';
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(snapshot.secondsLeft), 640, 46);
  // Round pips under each health bar.
  drawPips(ctx, 40, 60, a.roundsWon, false);
  drawPips(ctx, 1240, 60, b.roundsWon, true);
  // Meters at the bottom corners.
  drawMeter(ctx, 40, 668, a, false);
  drawMeter(ctx, 1240, 668, b, true);
  ctx.textBaseline = 'alphabetic';
}

function drawHealthBar(ctx, x, y, w, h, fighter, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  const ratio = Math.max(0, fighter.hp / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, fighter.def.palette.light);
  grad.addColorStop(1, fighter.def.palette.main);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w * (1 - ratio), y, w * ratio, h);
  else ctx.fillRect(x, y, w * ratio, h);
  // Low-health pulse.
  if (fighter.hp <= 25 && fighter.hp > 0) {
    ctx.strokeStyle = `rgba(255,60,40,${0.4 + 0.4 * Math.sin(Date.now() / 150)})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(fighter.def.name, flip ? x + w : x, y + h + 24);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(fighter.def.title, flip ? x + w : x, y + h + 42);
}

function drawPips(ctx, x, y, won, flip) {
  for (let i = 0; i < MATCH.roundsToWin; i += 1) {
    const px = flip ? x - i * 26 : x + i * 26;
    ctx.fillStyle = i < won ? '#ffd76a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(px - (flip ? 10 : 0) + (flip ? 0 : 10), y, 9, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, fighter, flip) {
  const w = 220;
  const h = 10;
  const bx = flip ? x - w : x;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, bx - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(bx, y, w, h);
  const ratio = fighter.meter / MATCH.maxMeter;
  ctx.fillStyle = ratio >= 0.5 ? '#7df9ff' : '#4a90a8';
  if (flip) ctx.fillRect(bx + w * (1 - ratio), y, w * ratio, h);
  else ctx.fillRect(bx, y, w * ratio, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(ratio >= 0.5 ? 'SPECIAL READY' : 'METER', flip ? x : x, y - 8);
}

/** Big centre banner: ROUND 1, FIGHT!, K.O.! and the like. */
export function drawBanner(ctx, banner) {
  if (!banner) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const scale = banner.text === 'FIGHT!' ? 1.15 : 1;
  ctx.font = `900 ${Math.round(84 * scale)}px "Trebuchet MS", sans-serif`;
  ctx.shadowColor = 'rgba(255,90,40,0.8)';
  ctx.shadowBlur = 34;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,5,10,0.85)';
  ctx.strokeText(banner.text, 640, 300);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(banner.text, 640, 300);
  ctx.shadowBlur = 0;
  if (banner.sub) {
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(20,5,10,0.8)';
    ctx.lineWidth = 5;
    ctx.strokeText(banner.sub, 640, 368);
    ctx.fillText(banner.sub, 640, 368);
  }
  ctx.restore();
}

/** The title screen: game name, fighters, controls and the start button. */
export function drawMenu(ctx, frame, buttons) {
  drawArena(ctx, frame);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(255,90,40,0.9)';
  ctx.shadowBlur = 28;
  ctx.font = '900 96px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('EMBER CLASH', 640, 168);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two fighters. One lantern yard. Best of three rounds.', 640, 216);
  ctx.restore();

  // The two fighters facing off on the menu, idling at the sides so the
  // centred buttons never cover them.
  const kaze = { def: { id: 'kaze', palette: PALETTE.kaze, height: 168, width: 62, speed: 265 }, height: 168, width: 62, x: 185, y: STAGE.floorY, facing: 1, pose: 'idle', state: 'idle', moveFrame: 0, walkSpeed: 0, flash: 0, stateFrames: 0, blockLow: false };
  const sable = { def: { id: 'sable', palette: PALETTE.sable, height: 182, width: 58, speed: 238 }, height: 182, width: 58, x: 1095, y: STAGE.floorY, facing: -1, pose: 'idle', state: 'idle', moveFrame: 0, walkSpeed: 0, flash: 0, stateFrames: 0, blockLow: false };
  drawFighter(ctx, kaze, frame);
  drawFighter(ctx, sable, frame);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '900 44px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', 640, 480);

  drawButton(ctx, buttons.start);
  drawButton(ctx, buttons.howto);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S crouch-block · F jab · G kick · H sweep · J uppercut · K fireball', 640, 668);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ crouch-block · , jab · . kick · / sweep · M uppercut · N fireball', 640, 692);
  if (buttons.howtoOpen) drawHowTo(ctx);
}

export function drawButton(ctx, button) {
  ctx.save();
  ctx.fillStyle = button.hover ? '#ff7a3c' : '#e8492f';
  roundRect(ctx, button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  ctx.restore();
}

function drawHowTo(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,16,0.92)';
  roundRect(ctx, 240, 120, 800, 470, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('How to fight', 280, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = '18px "Trebuchet MS", sans-serif';
  const lines = [
    'Walk into your rival and strike: jab is fast, kick reaches further,',
    'sweep hits low, uppercut launches them into the air.',
    '',
    'Hold AWAY from your rival to block high. Hold DOWN to crouch-block —',
    'the only guard that stops a low sweep. Blocking chips 1 HP.',
    '',
    'Landing hits and taking them builds meter. At half a bar, press your',
    'special key to throw a fireball — Ember Bolt for Kaze, Gale Wave for',
    'Sable. Two fireballs meeting in the air cancel each other out.',
    '',
    'A round ends by KO or when the 60-second clock runs out; the fighter',
    'with more health takes it. First to two rounds takes the match.',
    '',
    'Click START DUEL (or press Enter) to fight. M mutes the sound.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 280, 208 + i * 28));
  ctx.restore();
}

/** The match-end screen: winner, score and the rematch button. */
export function drawMatchEnd(ctx, snapshot, buttons) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,16,0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const winner = snapshot.winner;
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(255,90,40,0.9)';
  ctx.shadowBlur = 26;
  ctx.font = '900 80px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`${winner.def.name} WINS!`, 640, 250);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.def.name} ${winner.def.title} takes the lantern yard, ${winner.roundsWon} rounds to ${snapshot.fighters.find((f) => f !== winner).roundsWon}.`, 640, 312);
  drawButton(ctx, buttons.rematch);
  ctx.font = '16px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Press Enter or click REMATCH to fight again', 640, 560);
  ctx.restore();
}

/** Hit-test helper for the canvas buttons. */
export function inside(button, x, y) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

export { lerp };

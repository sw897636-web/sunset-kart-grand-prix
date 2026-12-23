// Sunset Kart Grand Prix: race flow, camera, showcase scenes and the game loop.

import {
  gridPlacement, itemBoxRows, boostPads, pointAt, shortcutPoint, CHECKPOINT_INDICES
} from "./track-layout.js";
import { RACER_DEFS, createKart, updateKartPhysics, resolveKartCollisions } from "./kart-physics.js";
import { updateItemBoxes, useItem, updateProjectiles } from "./item-system.js";
import { updateLapTiming, rankKarts } from "./lap-timing.js";
import { aiControl } from "./ai-drivers.js";
import { createInputMap } from "./input-map.js";
import { drawWorld } from "./render-world.js";
import { drawKarts } from "./render-karts.js";
import { drawHud, drawCountdown, drawTitle, drawResults } from "./hud.js";
import {
  unlockAudio, playCountdown, playPickup, playBoost, playSpin, playFanfare
} from "./audio.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const input = createInputMap(canvas);
const GRID_SLOTS = [2, 0, 1, 3, 4, 5, 6, 7];

function placeOnGrid(kart) {
  const spot = gridPlacement(kart.slot);
  kart.x = spot.x;
  kart.y = spot.y;
  kart.heading = spot.heading;
  kart.sampleIndex = spot.index;
}

function createRace() {
  const karts = RACER_DEFS.map((def, index) =>
    createKart(def, GRID_SLOTS[index], index === 0));
  karts.forEach(placeOnGrid);
  return {
    karts,
    itemBoxes: itemBoxRows(),
    boostPads: boostPads(),
    bananas: [],
    bubbles: [],
    confetti: [],
    state: "title",
    clock: 0,
    countdownEndsAt: 0,
    lastCountdownValue: 4,
    banner: "",
    bannerUntil: 0,
    resultsAt: 0,
    camera: { x: 1140, y: 1240, zoom: 0.66, viewWidth: WIDTH / 0.66, viewHeight: HEIGHT / 0.66 }
  };
}

let race = createRace();
let showcase = null;

function setBanner(text, seconds = 2.2) {
  race.banner = text;
  race.bannerUntil = performance.now() / 1000 + seconds;
}

function startCountdown(now) {
  const keepShowcase = showcase;
  race = createRace();
  showcase = keepShowcase;
  race.state = "countdown";
  race.countdownEndsAt = now + 3.4;
  race.lastCountdownValue = 4;
  unlockAudio();
}

function checkpointFor(index) {
  const relative = ((index - 78) % 600 + 600) % 600;
  let next = 0;
  for (const gate of CHECKPOINT_INDICES) {
    const gateRelative = ((gate - 78) % 600 + 600) % 600;
    if (gateRelative < relative) next += 1;
  }
  return next;
}

function stageKart(kart, index, lateral, lap, speed) {
  const spot = pointAt(index, lateral);
  kart.x = spot.x;
  kart.y = spot.y;
  kart.heading = spot.heading;
  kart.sampleIndex = spot.index;
  kart.lap = lap;
  kart.nextCheckpoint = checkpointFor(index);
  kart.speed = speed;
  kart.vx = Math.cos(spot.heading) * speed;
  kart.vy = Math.sin(spot.heading) * speed;
  kart.lapStartedAt = 0;
}

// Attract-mode scenes behind the title and for the maker's screenshots:
// real race state, rendered by the same code path as play.
function stageShowcase(name, now) {
  showcase = name;
  race = createRace();
  const [player, milo, peppa, bruno, yuki, otto, luna, rex] = race.karts;
  if (name === "grid") {
    race.state = "countdown";
    race.countdownEndsAt = now + 3.4;
    race.camera = { x: 1140, y: 1205, zoom: 0.64, viewWidth: WIDTH / 0.64, viewHeight: HEIGHT / 0.64 };
  } else if (name === "cover") {
    race.state = "racing";
    race.clock = 74.2;
    stageKart(milo, 306, 34, 2, 405);
    stageKart(player, 292, -28, 2, 392);
    stageKart(peppa, 279, 40, 2, 388);
    stageKart(bruno, 266, -46, 2, 380);
    stageKart(yuki, 253, 16, 2, 372);
    stageKart(otto, 240, -20, 2, 365);
    stageKart(luna, 227, 42, 2, 358);
    stageKart(rex, 214, -42, 2, 350);
    player.heading += 0.34;
    player.drifting = true;
    player.driftCharge = 1.1;
    player.item = "rocket";
    player.itemReadyAt = 0;
    player.boostUntil = now + 2;
    for (let i = 0; i < 16; i += 1) {
      player.smoke.push({
        x: player.x - Math.cos(player.heading) * (30 + i * 9) + (i % 3) * 7,
        y: player.y - Math.sin(player.heading) * (30 + i * 9) + (i % 4) * 5,
        bornAt: now - i * 0.03,
        dirt: false
      });
    }
    race.camera = { x: player.x + 130, y: player.y + 20, zoom: 0.8, viewWidth: WIDTH / 0.8, viewHeight: HEIGHT / 0.8 };
  } else if (name === "items") {
    // Action frame at the west hairpin: the player drifts the dirt
    // shortcut on boost while a homing bubble closes on the leader,
    // who is already spinning once from an earlier hit.
    race.state = "racing";
    race.clock = 58.4;
    stageKart(milo, 532, -20, 3, 120);
    stageKart(peppa, 522, 38, 3, 388);
    stageKart(player, 508, 0, 3, 430);
    stageKart(bruno, 498, -44, 3, 380);
    stageKart(yuki, 488, 24, 3, 372);
    stageKart(otto, 478, -30, 3, 365);
    stageKart(luna, 468, 42, 3, 358);
    stageKart(rex, 458, -16, 3, 350);
    const cutHere = shortcutPoint(0.45);
    const cutAhead = shortcutPoint(0.58);
    player.x = cutHere.x;
    player.y = cutHere.y;
    player.heading = Math.atan2(cutAhead.y - cutHere.y, cutAhead.x - cutHere.x) + 0.3;
    player.drifting = true;
    player.driftCharge = 1.2;
    player.boostUntil = now + 2;
    player.item = "rocket";
    player.itemReadyAt = 0;
    for (let i = 0; i < 18; i += 1) {
      player.smoke.push({
        x: player.x - Math.cos(player.heading) * (28 + i * 10) + (i % 3) * 8,
        y: player.y - Math.sin(player.heading) * (28 + i * 10) + (i % 4) * 6,
        bornAt: now - i * 0.03,
        dirt: true
      });
    }
    milo.spinUntil = now + 1.4;
    milo.heading += 2.2;
    peppa.shieldUntil = now + 5;
    race.bubbles.push({
      x: milo.x - 90, y: milo.y - 120, heading: 1.1, speed: 520,
      owner: player, target: milo, bornAt: now - 0.4
    });
    race.bananas.push({ x: bruno.x + 70, y: bruno.y + 90, owner: yuki, bornAt: now - 3 });
    race.camera = { x: 470, y: 770, zoom: 0.74, viewWidth: WIDTH / 0.74, viewHeight: HEIGHT / 0.74 };
  } else if (name === "finish") {
    race.state = "results";
    race.clock = 92.4;
    stageKart(player, 90, -14, 5, 420);
    stageKart(milo, 72, 30, 5, 400);
    stageKart(peppa, 63, -36, 5, 392);
    stageKart(bruno, 55, 16, 5, 384);
    stageKart(yuki, 47, -22, 5, 376);
    stageKart(otto, 39, 40, 5, 368);
    stageKart(luna, 31, -42, 5, 360);
    stageKart(rex, 23, 8, 5, 352);
    player.nextCheckpoint = CHECKPOINT_INDICES.length;
    player.lapTimes = [19.8, 18.1, 18.5, 17.9, 18.1];
    player.finishedAt = 92.4;
    player.boostUntil = now + 2;
    spawnConfetti(player.x, player.y);
    race.camera = { x: 920, y: 1245, zoom: 0.72, viewWidth: WIDTH / 0.72, viewHeight: HEIGHT / 0.72 };
  }
  rankKarts(race.karts);
}

function spawnConfetti(x, y) {
  const colors = ["#e63946", "#ffd60a", "#1d7fe0", "#2a9d4f", "#ff8fab", "#ffffff"];
  for (let i = 0; i < 130; i += 1) {
    race.confetti.push({
      x: x + (Math.random() - 0.5) * 520,
      y: y - 260 - Math.random() * 220,
      vx: (Math.random() - 0.5) * 60,
      vy: 90 + Math.random() * 130,
      size: 6 + Math.random() * 8,
      color: colors[i % colors.length],
      angle: Math.random() * Math.PI
    });
  }
}

function updateBoostPads(now) {
  for (const kart of race.karts) {
    if (kart.finishedAt || now < (kart.padCooldownUntil || 0)) continue;
    for (const pad of race.boostPads) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 46) {
        kart.boostUntil = Math.max(kart.boostUntil, now + 1.05);
        kart.padCooldownUntil = now + 2.5;
        if (kart.isPlayer) playBoost();
        break;
      }
    }
  }
}

function updateRace(now, dt) {
  input.poll();
  if (race.state === "title") {
    if (input.consumeStart()) startCountdown(now);
    return;
  }
  if (race.state === "countdown") {
    const remaining = race.countdownEndsAt - now;
    const value = Math.ceil(remaining - 0.4);
    if (value !== race.lastCountdownValue && value >= 0 && value <= 3) {
      race.lastCountdownValue = value;
      if (!showcase) playCountdown(value === 0);
    }
    if (remaining <= 0) {
      race.state = "racing";
      race.clock = 0;
      race.karts.forEach((kart) => { kart.lapStartedAt = 0; });
      setBanner("GO!", 1.1);
    }
    return;
  }
  if (race.state === "results") {
    if (input.consumeRestart() || input.consumeStart()) startCountdown(now);
    updateConfetti(dt);
    return;
  }

  race.clock += dt;
  const player = race.karts[0];
  const hadItem = Boolean(player.item);
  for (const kart of race.karts) {
    const prevX = kart.x;
    const prevY = kart.y;
    let control;
    if (kart.isPlayer && !kart.finishedAt) {
      control = input;
      if (input.consumeItem() && useItem(kart, race, now)) playBoost();
    } else if (kart.finishedAt) {
      control = aiControl(kart, race, now);
      control.throttle = kart.speed < 240;
    } else {
      control = aiControl(kart, race, now);
    }
    updateKartPhysics(kart, control, now, dt);
    const event = updateLapTiming(kart, prevX, prevY, race.clock);
    if (kart.isPlayer && event === "final-lap") setBanner("FINAL LAP!");
    if (kart.isPlayer && event === "lap") setBanner("LAP " + kart.lap + "!");
    if (kart.isPlayer && event === "finished") {
      setBanner("FINISH!", 2.6);
      spawnConfetti(kart.x, kart.y);
      playFanfare();
      race.resultsAt = now + 1.6;
    }
  }
  resolveKartCollisions(race.karts);
  updateItemBoxes(race.itemBoxes, race.karts, now);
  if (!hadItem && player.item) playPickup();
  updateProjectiles(race, now, dt);
  updateBoostPads(now);
  rankKarts(race.karts);
  updateConfetti(dt);
  if (player.finishedAt && now >= race.resultsAt) race.state = "results";
  if (input.consumeRestart()) startCountdown(now);
}

function updateConfetti(dt) {
  for (const piece of race.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.angle += dt * 5;
  }
  race.confetti = race.confetti.filter((piece) => piece.y < 1750);
}

function updateCamera(now, dt) {
  if (showcase) return;
  const player = race.karts[0];
  let targetX;
  let targetY;
  let targetZoom;
  if (race.state === "title" || race.state === "countdown") {
    targetX = 1140 + Math.sin(now * 0.16) * 60;
    targetY = 1215;
    targetZoom = 0.66;
  } else {
    targetX = player.x + player.vx * 0.34;
    targetY = player.y + player.vy * 0.34;
    targetZoom = 0.94 - Math.min(0.16, Math.abs(player.speed) / 4200);
  }
  const ease = Math.min(1, dt * 4.2);
  race.camera.x += (targetX - race.camera.x) * ease;
  race.camera.y += (targetY - race.camera.y) * ease;
  race.camera.zoom += (targetZoom - race.camera.zoom) * Math.min(1, dt * 2.4);
  race.camera.viewWidth = WIDTH / race.camera.zoom;
  race.camera.viewHeight = HEIGHT / race.camera.zoom;
}

function draw(now) {
  const camera = race.camera;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#6db34e";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawWorld(ctx, race, camera, now);
  drawKarts(ctx, race.karts, now);
  for (const piece of race.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (race.state !== "title") drawHud(ctx, race, WIDTH, HEIGHT, now);
  if (race.state === "countdown") {
    const value = showcase === "grid" ? 3
      : Math.max(0, Math.ceil(race.countdownEndsAt - now - 0.4));
    drawCountdown(ctx, WIDTH, HEIGHT, value);
  }
  if (race.state === "title") drawTitle(ctx, WIDTH, HEIGHT, now);
  if (race.state === "results") drawResults(ctx, race, WIDTH, HEIGHT);
}

const hash = window.location.hash.replace("#", "");
if (["cover", "grid", "items", "finish"].includes(hash)) {
  stageShowcase(hash, performance.now() / 1000);
}

let lastTime = performance.now() / 1000;
function frame() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.05, Math.max(0, now - lastTime));
  lastTime = now;
  if (!showcase) {
    updateRace(now, dt);
    updateCamera(now, dt);
  } else if (race.state === "results") {
    updateConfetti(dt);
  }
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

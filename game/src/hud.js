// Screen furniture: lap counter, position, item slot, minimap, banners, results.

import { CENTERLINE, SAMPLE_COUNT, FINISH_INDEX, TOTAL_LAPS } from "./track-layout.js";
import { ITEM_DEFS } from "./item-system.js";
import { formatRaceTime, ordinal } from "./lap-timing.js";

const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";

function panel(ctx, x, y, w, h, radius = 16) {
  ctx.fillStyle = "rgba(13,22,43,0.94)";
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function bigText(ctx, text, x, y, size, color = "#ffffff", align = "center") {
  ctx.font = "900 " + size + "px " + FONT;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(4, size / 8);
  ctx.strokeStyle = "rgba(10,15,30,0.9)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawItemIcon(ctx, item, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 64;
  ctx.scale(s, s);
  if (item === "rocket") {
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.quadraticCurveTo(8, -15, -14, -11);
    ctx.lineTo(-14, 11);
    ctx.quadraticCurveTo(8, 15, 26, 0);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(6, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd60a";
    ctx.beginPath();
    ctx.moveTo(-14, -11);
    ctx.lineTo(-27, -20);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-27, 20);
    ctx.lineTo(-14, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff8500";
    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.lineTo(-34, 0);
    ctx.lineTo(-16, 6);
    ctx.closePath();
    ctx.fill();
  } else if (item === "bubble") {
    const glow = ctx.createRadialGradient(-8, -10, 3, 0, 0, 27);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(0.5, "#90e0ef");
    glow.addColorStop(1, "#1d7fe0");
    ctx.fillStyle = glow;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(-9, -11, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === "banana") {
    ctx.strokeStyle = "#ffd60a";
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -6, 21, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.strokeStyle = "#fff3b0";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -8, 21, 0.45, Math.PI - 0.45);
    ctx.stroke();
    ctx.strokeStyle = "#6a4c00";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(19, -15);
    ctx.lineTo(26, -26);
    ctx.stroke();
  } else if (item === "shield") {
    ctx.fillStyle = "#b517f5";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? 28 : 13;
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawMinimap(ctx, race, x, y, w, h) {
  panel(ctx, x, y, w, h, 14);
  const scaleX = (w - 26) / 2450;
  const scaleY = (h - 26) / 1600;
  const mapX = (worldX) => x + 13 + worldX * scaleX;
  const mapY = (worldY) => y + 13 + worldY * scaleY;
  ctx.strokeStyle = "#f8f9fa";
  ctx.lineWidth = 9;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i += 4) {
    const p = CENTERLINE[i % SAMPLE_COUNT];
    if (i === 0) ctx.moveTo(mapX(p.x), mapY(p.y));
    else ctx.lineTo(mapX(p.x), mapY(p.y));
  }
  ctx.stroke();
  ctx.strokeStyle = "#3b4252";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(mapX(CENTERLINE[FINISH_INDEX].x) - 3, mapY(CENTERLINE[FINISH_INDEX].y) - 8, 6, 16);
  for (const kart of race.karts) {
    ctx.fillStyle = kart.def.color;
    ctx.strokeStyle = kart.isPlayer ? "#ffd60a" : "#ffffff";
    ctx.lineWidth = kart.isPlayer ? 3.5 : 2;
    ctx.beginPath();
    ctx.arc(mapX(kart.x), mapY(kart.y), kart.isPlayer ? 7.5 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawHud(ctx, race, width, height, now) {
  const player = race.karts[0];
  drawMinimap(ctx, race, 22, 20, 252, 172);

  // Lap counter: dead centre at the top, readable in a thumbnail.
  panel(ctx, width / 2 - 150, 18, 300, 84);
  bigText(ctx, "LAP " + Math.min(player.lap, TOTAL_LAPS) + "/" + TOTAL_LAPS,
    width / 2, 52, 52, "#ffd60a");
  ctx.font = "800 20px " + FONT;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(formatRaceTime(race.clock), width / 2, 88);

  // Position, top right.
  panel(ctx, width - 232, 18, 210, 104);
  bigText(ctx, ordinal(player.racePosition), width - 127, 58, 62,
    player.racePosition === 1 ? "#ffd60a" : "#ffffff");
  ctx.font = "800 19px " + FONT;
  ctx.textAlign = "center";
  ctx.fillStyle = "#caf0f8";
  ctx.fillText("of " + race.karts.length + " karts", width - 127, 100);

  // Speed, bottom left.
  panel(ctx, 22, height - 108, 196, 86);
  const kmh = Math.round(Math.abs(player.speed) * 0.42);
  bigText(ctx, String(kmh), 92, height - 68, 50, "#ffffff");
  ctx.font = "800 18px " + FONT;
  ctx.textAlign = "left";
  ctx.fillStyle = "#caf0f8";
  ctx.fillText("km/h", 148, height - 56);
  if (player.drifting) {
    ctx.fillStyle = player.driftCharge > 0.75 ? "#ffd60a" : "#90e0ef";
    ctx.fillRect(38, height - 38, Math.min(164, player.driftCharge * 110), 9);
  }

  // Item slot, bottom right, glowing while loaded.
  const slotX = width - 178;
  const slotY = height - 178;
  ctx.save();
  if (player.item) {
    ctx.shadowColor = ITEM_DEFS[player.item].color;
    ctx.shadowBlur = 26 + Math.sin(now * 6) * 8;
  }
  panel(ctx, slotX, slotY, 156, 156, 22);
  ctx.restore();
  if (player.item) {
    const ready = now >= player.itemReadyAt;
    drawItemIcon(ctx, player.item, slotX + 78, slotY + 66, ready ? 92 : 70);
    ctx.font = "900 16px " + FONT;
    ctx.textAlign = "center";
    ctx.fillStyle = ITEM_DEFS[player.item].color;
    ctx.fillText(ITEM_DEFS[player.item].label, slotX + 78, slotY + 128);
  } else {
    ctx.font = "900 44px " + FONT;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.fillText("?", slotX + 78, slotY + 72);
    ctx.font = "800 17px " + FONT;
    ctx.fillText("ITEM", slotX + 78, slotY + 122);
  }

  if (player.wrongWay && race.state === "racing") {
    bigText(ctx, "WRONG WAY!", width / 2, 150, 44, "#ff5964");
  }
  if (race.banner && now < race.bannerUntil) {
    bigText(ctx, race.banner, width / 2, height * 0.34, 76, "#ffd60a");
  }
}

export function drawCountdown(ctx, width, height, value) {
  const label = value > 0 ? String(value) : "GO!";
  const color = value > 0 ? "#ffffff" : "#7bf56b";
  ctx.fillStyle = "rgba(10,15,30,0.22)";
  ctx.fillRect(0, 0, width, height);
  bigText(ctx, label, width / 2, height * 0.42, 190, color);
  ctx.font = "800 26px " + FONT;
  ctx.textAlign = "center";
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(10,15,30,0.9)";
  ctx.strokeText("W / Up to drive - Shift to drift - E or click to use an item",
    width / 2, height - 44);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("W / Up to drive - Shift to drift - E or click to use an item",
    width / 2, height - 44);
}

export function drawTitle(ctx, width, height, now) {
  ctx.fillStyle = "rgba(10,15,30,0.38)";
  ctx.fillRect(0, 0, width, height);
  bigText(ctx, "SUNSET KART", width / 2, height * 0.30, 104, "#ffd60a");
  bigText(ctx, "GRAND PRIX", width / 2, height * 0.30 + 92, 104, "#ffffff");
  ctx.font = "800 29px " + FONT;
  ctx.textAlign = "center";
  ctx.fillStyle = "#caf0f8";
  ctx.fillText("8 karts - 5 laps - item boxes - one dirt shortcut", width / 2, height * 0.30 + 162);
  const pulse = 1 + Math.sin(now * 4) * 0.04;
  ctx.save();
  ctx.translate(width / 2, height * 0.74);
  ctx.scale(pulse, pulse);
  bigText(ctx, "PRESS ENTER OR CLICK TO RACE", 0, 0, 40, "#7bf56b");
  ctx.restore();
  ctx.font = "700 22px " + FONT;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Arrows / WASD drive - mouse steers - Shift drifts for a mini-turbo - E uses items",
    width / 2, height * 0.74 + 52);
}

export function drawResults(ctx, race, width, height) {
  const player = race.karts[0];
  const ordered = [...race.karts].sort((a, b) => a.racePosition - b.racePosition);
  panel(ctx, width / 2 - 330, 122, 660, 512, 24);
  bigText(ctx, player.racePosition === 1 ? "YOU WIN!" : "FINISH - " + ordinal(player.racePosition),
    width / 2, 176, 62, player.racePosition === 1 ? "#ffd60a" : "#ffffff");
  ctx.font = "800 23px " + FONT;
  ctx.textAlign = "center";
  ctx.fillStyle = "#caf0f8";
  const best = player.lapTimes.length ? Math.min(...player.lapTimes) : NaN;
  ctx.fillText("Your best lap " + formatRaceTime(best) +
    " - total " + formatRaceTime(player.finishedAt || race.clock), width / 2, 222);
  ordered.forEach((kart, index) => {
    const y = 268 + index * 40;
    ctx.fillStyle = kart.isPlayer ? "rgba(255,214,10,0.22)" : "rgba(255,255,255,0.06)";
    ctx.beginPath();
    ctx.roundRect(width / 2 - 292, y - 19, 584, 38, 10);
    ctx.fill();
    ctx.fillStyle = kart.def.color;
    ctx.beginPath();
    ctx.arc(width / 2 - 252, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "900 24px " + FONT;
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(ordinal(index + 1) + "  " + kart.def.name, width / 2 - 226, y + 1);
    ctx.textAlign = "right";
    ctx.fillStyle = "#caf0f8";
    ctx.fillText(kart.finishedAt ? formatRaceTime(kart.finishedAt)
      : "Lap " + Math.min(kart.lap, TOTAL_LAPS), width / 2 + 262, y + 1);
  });
  ctx.font = "800 24px " + FONT;
  ctx.textAlign = "center";
  ctx.fillStyle = "#7bf56b";
  ctx.fillText("Press R or Enter to race again", width / 2, 604);
}

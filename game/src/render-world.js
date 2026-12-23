// Drawing Sunset Bay Circuit: grass, kerbs, gantry, grandstand, trees and props.

import {
  CENTERLINE, SAMPLE_COUNT, TRACK_WIDTH, FINISH_INDEX, shortcutPoint, SHORTCUT
} from "./track-layout.js";

function ribbonPath(ctx, halfWidth, lateralShift = 0) {
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i += 1) {
    const p = CENTERLINE[i % SAMPLE_COUNT];
    const x = p.x + p.normalX * (halfWidth + lateralShift);
    const y = p.y + p.normalY * (halfWidth + lateralShift);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  for (let i = SAMPLE_COUNT; i >= 0; i -= 1) {
    const p = CENTERLINE[i % SAMPLE_COUNT];
    ctx.lineTo(p.x - p.normalX * (halfWidth - lateralShift),
      p.y - p.normalY * (halfWidth - lateralShift));
  }
  ctx.closePath();
}

function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const TREES = (() => {
  const random = seededRandom(20261223);
  const trees = [];
  let guard = 0;
  while (trees.length < 90 && guard < 900) {
    guard += 1;
    const x = 60 + random() * 2380;
    const y = 60 + random() * 1480;
    let clear = true;
    for (let i = 0; i < SAMPLE_COUNT; i += 6) {
      const p = CENTERLINE[i];
      if (Math.hypot(x - p.x, y - p.y) < TRACK_WIDTH / 2 + 74) {
        clear = false;
        break;
      }
    }
    if (clear && x < 2220 && Math.hypot(x - 1160, y - 1290) > 380) {
      trees.push({ x, y, r: 24 + random() * 26, tone: random() });
    }
  }
  return trees;
})();

function drawGrass(ctx, camera) {
  const left = camera.x - camera.viewWidth / 2 - 80;
  const top = camera.y - camera.viewHeight / 2 - 80;
  const width = camera.viewWidth + 160;
  const height = camera.viewHeight + 160;
  ctx.fillStyle = "#6db34e";
  ctx.fillRect(left, top, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  ctx.translate(left, top);
  ctx.rotate(-0.32);
  for (let band = -8; band < 30; band += 1) {
    ctx.fillStyle = band % 2 === 0 ? "rgba(255,255,255,0.055)" : "rgba(0,60,0,0.05)";
    ctx.fillRect(band * 150, -500, 150, height + 1100);
  }
  ctx.restore();
  // The bay itself, glittering beyond the east sweeper.
  const water = ctx.createLinearGradient(2250, 0, 2750, 900);
  water.addColorStop(0, "#39c2d7");
  water.addColorStop(1, "#1d7fe0");
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(2620, 620, 430, 760, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(2380 + i * 46, 240 + i * 130, 34, 0.4, 2.4);
    ctx.stroke();
  }
}

function drawShortcut(ctx) {
  ctx.lineCap = "round";
  ctx.strokeStyle = "#c9a166";
  ctx.lineWidth = SHORTCUT.width;
  ctx.beginPath();
  for (let i = 0; i <= 28; i += 1) {
    const p = shortcutPoint(i / 28);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(120,82,40,0.45)";
  ctx.lineWidth = 7;
  for (const offset of [-16, 16]) {
    ctx.beginPath();
    for (let i = 0; i <= 28; i += 1) {
      const p = shortcutPoint(i / 28);
      if (i === 0) ctx.moveTo(p.x + offset, p.y);
      else ctx.lineTo(p.x + offset, p.y);
    }
    ctx.stroke();
  }
}

function drawTrackSurface(ctx) {
  ribbonPath(ctx, TRACK_WIDTH / 2 + 30);
  ctx.fillStyle = "#e3c98f";
  ctx.fill();
  // Red and white kerbs, alternating every few samples.
  for (let i = 0; i < SAMPLE_COUNT; i += 5) {
    ctx.fillStyle = (i / 5) % 2 === 0 ? "#d62828" : "#f8f9fa";
    for (const side of [1, -1]) {
      ctx.beginPath();
      for (let s = 0; s <= 5; s += 1) {
        const p = CENTERLINE[(i + s) % SAMPLE_COUNT];
        const x = p.x + p.normalX * side * (TRACK_WIDTH / 2 + 13);
        const y = p.y + p.normalY * side * (TRACK_WIDTH / 2 + 13);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let s = 5; s >= 0; s -= 1) {
        const p = CENTERLINE[(i + s) % SAMPLE_COUNT];
        ctx.lineTo(p.x + p.normalX * side * (TRACK_WIDTH / 2 - 3),
          p.y + p.normalY * side * (TRACK_WIDTH / 2 - 3));
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  ribbonPath(ctx, TRACK_WIDTH / 2);
  const asphalt = ctx.createLinearGradient(0, 200, 0, 1400);
  asphalt.addColorStop(0, "#4a5262");
  asphalt.addColorStop(0.55, "#3b4252");
  asphalt.addColorStop(1, "#454d5e");
  ctx.fillStyle = asphalt;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.92)";
  ctx.lineWidth = 5;
  for (const side of [1, -1]) {
    ctx.beginPath();
    for (let i = 0; i <= SAMPLE_COUNT; i += 1) {
      const p = CENTERLINE[i % SAMPLE_COUNT];
      const x = p.x + p.normalX * side * (TRACK_WIDTH / 2 - 8);
      const y = p.y + p.normalY * side * (TRACK_WIDTH / 2 - 8);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(255,214,10,0.75)";
  ctx.lineWidth = 6;
  ctx.setLineDash([34, 40]);
  ctx.beginPath();
  for (let i = 0; i <= SAMPLE_COUNT; i += 1) {
    const p = CENTERLINE[i % SAMPLE_COUNT];
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawStartLineAndGantry(ctx, now) {
  const p = CENTERLINE[FINISH_INDEX];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.heading);
  const rows = 8;
  const cols = 2;
  const cellW = 17;
  const cellH = TRACK_WIDTH / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#111111" : "#ffffff";
      ctx.fillRect(-cellW + c * cellW, -TRACK_WIDTH / 2 + r * cellH, cellW, cellH);
    }
  }
  // Gantry posts and the checkered FINISH banner overhead.
  ctx.fillStyle = "#22304d";
  ctx.fillRect(-13, -TRACK_WIDTH / 2 - 64, 26, 58);
  ctx.fillRect(-13, TRACK_WIDTH / 2 + 6, 26, 58);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.fillRect(6, -TRACK_WIDTH / 2 - 52, 30, TRACK_WIDTH + 104);
  ctx.fillStyle = "#14213d";
  ctx.fillRect(-24, -TRACK_WIDTH / 2 - 58, 48, TRACK_WIDTH + 116);
  for (let r = 0; r < 14; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#111111";
      ctx.fillRect(-24 + c * 24, -TRACK_WIDTH / 2 - 58 + r * ((TRACK_WIDTH + 116) / 14),
        24, (TRACK_WIDTH + 116) / 14);
    }
  }
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "#ffd60a";
  ctx.strokeStyle = "#14213d";
  ctx.lineWidth = 7;
  ctx.font = "900 44px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const wave = Math.sin(now * 3) * 2;
  ctx.strokeText("FINISH", wave, 0);
  ctx.fillText("FINISH", wave, 0);
  ctx.restore();
  ctx.restore();
}

function drawGrandstand(ctx, now) {
  ctx.save();
  ctx.translate(1160, 1465);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(-308, -58, 636, 150);
  ctx.fillStyle = "#e9ecef";
  ctx.fillRect(-320, -70, 640, 150);
  const crowd = ["#e63946", "#ffd60a", "#1d7fe0", "#2a9d4f", "#ff8fab", "#ffffff"];
  const random = seededRandom(777);
  for (let row = 0; row < 5; row += 1) {
    ctx.fillStyle = row % 2 === 0 ? "#ced4da" : "#dee2e6";
    ctx.fillRect(-320, -70 + row * 24, 640, 24);
    for (let seat = 0; seat < 46; seat += 1) {
      const bounce = Math.sin(now * 6 + seat * 1.3 + row) * 2.2;
      ctx.fillStyle = crowd[Math.floor(random() * crowd.length)];
      ctx.beginPath();
      ctx.arc(-302 + seat * 13.4, -56 + row * 24 + bounce, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#c1121f";
  ctx.fillRect(-320, 50, 640, 30);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 25px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SUNSET BAY GRAND PRIX", 0, 66);
  ctx.restore();
}

function drawTreesAndCones(ctx) {
  for (const tree of TREES) {
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.beginPath();
    ctx.ellipse(tree.x + 12, tree.y + 14, tree.r, tree.r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tree.tone > 0.72 ? "#e76f51" : "#2d6a4f";
    ctx.beginPath();
    ctx.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tree.tone > 0.72 ? "#f4a261" : "#40916c";
    ctx.beginPath();
    ctx.arc(tree.x - tree.r * 0.3, tree.y - tree.r * 0.3, tree.r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.20)";
    ctx.beginPath();
    ctx.arc(tree.x - tree.r * 0.42, tree.y - tree.r * 0.45, tree.r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ff8500";
  for (let i = 18; i < SAMPLE_COUNT; i += 46) {
    const p = CENTERLINE[i];
    for (const side of [1, -1]) {
      const x = p.x + p.normalX * side * (TRACK_WIDTH / 2 + 34);
      const y = p.y + p.normalY * side * (TRACK_WIDTH / 2 + 34);
      ctx.beginPath();
      ctx.moveTo(x, y - 13);
      ctx.lineTo(x + 10, y + 10);
      ctx.lineTo(x - 10, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x - 6, y + 1, 12, 4);
      ctx.fillStyle = "#ff8500";
    }
  }
}

export function drawItemBoxes(ctx, boxes, now) {
  for (const box of boxes) {
    if (!box.active) continue;
    const bob = Math.sin(now * 3.4 + box.spin) * 4;
    const hue = (now * 140 + box.spin * 7) % 360;
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.beginPath();
    ctx.ellipse(4, 24 - bob, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(Math.sin(now * 2.2 + box.spin) * 0.16);
    ctx.shadowColor = "hsl(" + hue + ", 100%, 65%)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "hsla(" + hue + ", 95%, 58%, 0.92)";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-23, -23, 46, 46, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 2);
    ctx.restore();
  }
}

export function drawBoostPads(ctx, pads, now) {
  for (const pad of pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.heading);
    ctx.fillStyle = "rgba(255,133,0,0.30)";
    ctx.beginPath();
    ctx.roundRect(-34, -34, 68, 68, 12);
    ctx.fill();
    const pulse = 0.65 + Math.sin(now * 7) * 0.3;
    ctx.fillStyle = "rgba(255,214,10," + pulse + ")";
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-24 + i * 20, -24);
      ctx.lineTo(-4 + i * 20, 0);
      ctx.lineTo(-24 + i * 20, 24);
      ctx.lineTo(-14 + i * 20, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawDroppedItems(ctx, race, now) {
  for (const banana of race.bananas) {
    ctx.save();
    ctx.translate(banana.x, banana.y);
    ctx.rotate(Math.sin(now * 2 + banana.x) * 0.3);
    ctx.strokeStyle = "#ffd60a";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, -4, 17, 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.strokeStyle = "#8a6d00";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(15, -12);
    ctx.lineTo(20, -20);
    ctx.stroke();
    ctx.restore();
  }
  for (const bubble of race.bubbles) {
    ctx.save();
    ctx.translate(bubble.x, bubble.y);
    const glow = ctx.createRadialGradient(-7, -8, 2, 0, 0, 26);
    glow.addColorStop(0, "rgba(255,255,255,0.95)");
    glow.addColorStop(0.45, "rgba(120,220,255,0.75)");
    glow.addColorStop(1, "rgba(29,127,224,0.55)");
    ctx.fillStyle = glow;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// A wooden sign at the dirt cut so the brave line reads at a glance.
function drawShortcutSign(ctx) {
  const base = shortcutPoint(0.6);
  ctx.save();
  ctx.translate(base.x + 118, base.y - 10);
  ctx.rotate(0.12);
  ctx.fillStyle = "#6b4a26";
  ctx.fillRect(-5, 6, 10, 42);
  ctx.fillStyle = "#8a5a2b";
  ctx.strokeStyle = "#4a2f14";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-86, -30, 172, 42, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffe9b8";
  ctx.font = "900 25px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SHORTCUT >", 0, 0);
  ctx.restore();
}

export function drawWorld(ctx, race, camera, now) {
  drawGrass(ctx, camera);
  drawShortcut(ctx);
  drawTrackSurface(ctx);
  drawBoostPads(ctx, race.boostPads, now);
  drawStartLineAndGantry(ctx, now);
  drawGrandstand(ctx, now);
  drawTreesAndCones(ctx);
  drawShortcutSign(ctx);
  drawDroppedItems(ctx, race, now);
  drawItemBoxes(ctx, race.itemBoxes, now);
}

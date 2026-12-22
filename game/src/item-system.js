// Item boxes and the four pickups: comeback-weighted so trailing karts get help.

import { spinKartOnce } from "./kart-physics.js";

export const ITEM_DEFS = {
  rocket: { label: "TURBO ROCKET", short: "TURBO", color: "#ff8500", icon: "rocket" },
  bubble: { label: "HOMING BUBBLE", short: "BUBBLE", color: "#4cc9f0", icon: "bubble" },
  banana: { label: "BANANA PEEL", short: "BANANA", color: "#ffd60a", icon: "banana" },
  shield: { label: "STAR SHIELD", short: "SHIELD", color: "#b517f5", icon: "shield" }
};

export function rollItem(position, fieldSize, random = Math.random) {
  const behind = fieldSize <= 1 ? 0 : (position - 1) / (fieldSize - 1);
  const weights = [
    ["banana", 34 - behind * 20],
    ["shield", 22],
    ["rocket", 18 + behind * 30],
    ["bubble", 14 + behind * 26]
  ];
  let total = 0;
  for (const [, weight] of weights) total += weight;
  let pick = random() * total;
  for (const [item, weight] of weights) {
    pick -= weight;
    if (pick <= 0) return item;
  }
  return "banana";
}

export function updateItemBoxes(boxes, karts, now) {
  for (const box of boxes) {
    if (!box.active && now >= box.respawnAt) box.active = true;
    if (!box.active) continue;
    for (const kart of karts) {
      if (kart.item || kart.finishedAt) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 42) {
        box.active = false;
        box.respawnAt = now + 6;
        kart.item = rollItem(kart.racePosition, karts.length);
        kart.itemReadyAt = now + 0.65;
        break;
      }
    }
  }
}

export function useItem(kart, race, now) {
  if (!kart.item || now < kart.itemReadyAt || kart.finishedAt) return null;
  const item = kart.item;
  kart.item = null;
  if (item === "rocket") {
    kart.boostUntil = Math.max(kart.boostUntil, now + 1.7);
  } else if (item === "shield") {
    kart.shieldUntil = now + 6;
    kart.boostUntil = Math.max(kart.boostUntil, now + 0.7);
  } else if (item === "banana") {
    race.bananas.push({
      x: kart.x - Math.cos(kart.heading) * 52,
      y: kart.y - Math.sin(kart.heading) * 52,
      owner: kart,
      bornAt: now
    });
  } else if (item === "bubble") {
    const ahead = race.karts
      .filter((other) => other !== kart && !other.finishedAt && other.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    race.bubbles.push({
      x: kart.x + Math.cos(kart.heading) * 44,
      y: kart.y + Math.sin(kart.heading) * 44,
      heading: kart.heading,
      speed: 560,
      target: ahead || null,
      owner: kart,
      bornAt: now
    });
  }
  return item;
}

export function updateProjectiles(race, now, dt) {
  race.bubbles = race.bubbles.filter((bubble) => now - bubble.bornAt < 7);
  for (const bubble of race.bubbles) {
    if (bubble.target && !bubble.target.finishedAt) {
      const wanted = Math.atan2(bubble.target.y - bubble.y, bubble.target.x - bubble.x);
      let turn = wanted - bubble.heading;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      bubble.heading += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn));
    }
    bubble.x += Math.cos(bubble.heading) * bubble.speed * dt;
    bubble.y += Math.sin(bubble.heading) * bubble.speed * dt;
    for (const kart of race.karts) {
      if (kart === bubble.owner || kart.finishedAt) continue;
      if (Math.hypot(kart.x - bubble.x, kart.y - bubble.y) < 40) {
        spinKartOnce(kart, now);
        bubble.bornAt = now - 99;
        break;
      }
    }
  }
  race.bananas = race.bananas.filter((banana) => now - banana.bornAt < 45);
  for (const banana of race.bananas) {
    for (const kart of race.karts) {
      if (kart.finishedAt) continue;
      if (kart === banana.owner && now - banana.bornAt < 1.2) continue;
      if (Math.hypot(kart.x - banana.x, kart.y - banana.y) < 34) {
        if (spinKartOnce(kart, now)) banana.bornAt = now - 99;
        break;
      }
    }
  }
  race.bananas = race.bananas.filter((banana) => now - banana.bornAt < 45);
}

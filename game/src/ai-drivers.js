// Rival drivers: follow a personal racing line, brake for corners, use items.

import { pointAt, curvatureAt } from "./track-layout.js";
import { useItem } from "./item-system.js";

export function aiControl(kart, race, now) {
  const personality = 0.55 + (kart.slot % 4) * 0.16;
  const sway = Math.sin(now * 0.35 * personality + kart.slot * 1.7) * 34;
  const lookAhead = kart.offTrack ? 12 : 26 + Math.abs(kart.speed) * 0.055;
  const target = pointAt(kart.sampleIndex + lookAhead, kart.offTrack ? 0 : sway);
  const wanted = Math.atan2(target.y - kart.y, target.x - kart.x);
  let turn = wanted - kart.heading;
  while (turn > Math.PI) turn -= Math.PI * 2;
  while (turn < -Math.PI) turn += Math.PI * 2;

  const bend = curvatureAt(kart.sampleIndex + 18);
  let targetSpeed = 430 * kart.def.skill * (1 - Math.min(0.42, bend * 0.55));
  const player = race.karts[0];
  const gap = player.progress - kart.progress;
  if (gap > 260) targetSpeed *= 1.045;
  if (gap < -340) targetSpeed *= 0.97;

  if (kart.item && now > kart.itemReadyAt + 0.8 + (kart.slot % 3) * 0.7) {
    useItem(kart, race, now);
  }

  return {
    steer: Math.max(-1, Math.min(1, turn * 2.1)),
    throttle: kart.speed < targetSpeed,
    brake: kart.speed > targetSpeed + 85 && bend > 0.35,
    drift: Math.abs(turn) > 0.62 && kart.speed > 300
  };
}

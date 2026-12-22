// Arcade kart handling: grip, drift with a mini-turbo charge, boosts and spins.

import { TRACK_WIDTH, nearestSample, distanceToShortcut, SHORTCUT } from "./track-layout.js";

export const RACER_DEFS = [
  { name: "YOU", color: "#e63946", accent: "#ffffff", number: 7, skill: 1.0 },
  { name: "MILO", color: "#1d7fe0", accent: "#ffe66d", number: 3, skill: 0.985 },
  { name: "PEPPA", color: "#ff8fab", accent: "#5a189a", number: 9, skill: 0.975 },
  { name: "BRUNO", color: "#2a9d4f", accent: "#ffffff", number: 5, skill: 0.965 },
  { name: "YUKI", color: "#8e44ec", accent: "#7bf1d3", number: 8, skill: 0.955 },
  { name: "OTTO", color: "#ff8500", accent: "#14213d", number: 4, skill: 0.945 },
  { name: "LUNA", color: "#00b4a2", accent: "#ffffff", number: 6, skill: 0.935 },
  { name: "REX", color: "#ffd60a", accent: "#c1121f", number: 2, skill: 0.925 }
];

export function createKart(def, slot, isPlayer) {
  return {
    def,
    slot,
    isPlayer,
    x: 0,
    y: 0,
    heading: 0,
    vx: 0,
    vy: 0,
    speed: 0,
    sampleIndex: 0,
    offTrack: false,
    drifting: false,
    driftCharge: 0,
    driftDirection: 0,
    boostUntil: 0,
    spinUntil: 0,
    shieldUntil: 0,
    item: null,
    itemReadyAt: 0,
    lap: 1,
    nextCheckpoint: 0,
    progress: 0,
    racePosition: slot + 1,
    finishedAt: 0,
    lapStartedAt: 0,
    lapTimes: [],
    wrongWay: false,
    smoke: []
  };
}

const BASE_TOP_SPEED = 430;
const BOOST_TOP_SPEED = 620;

export function updateKartPhysics(kart, control, now, dt) {
  const spinning = now < kart.spinUntil;
  const boosting = now < kart.boostUntil;
  const forwardX = Math.cos(kart.heading);
  const forwardY = Math.sin(kart.heading);
  let forwardSpeed = kart.vx * forwardX + kart.vy * forwardY;
  let lateralSpeed = -kart.vx * forwardY + kart.vy * forwardX;

  const wantDrift = control.drift && Math.abs(control.steer) > 0.15 && forwardSpeed > 190 && !spinning;
  if (wantDrift && !kart.drifting) {
    kart.drifting = true;
    kart.driftDirection = Math.sign(control.steer);
    kart.driftCharge = 0;
  }
  if (kart.drifting && (!control.drift || forwardSpeed < 130 || spinning)) {
    if (kart.driftCharge > 0.75) {
      kart.boostUntil = Math.max(kart.boostUntil, now + 0.55 + kart.driftCharge * 0.35);
    }
    kart.drifting = false;
    kart.driftCharge = 0;
  }
  if (kart.drifting) kart.driftCharge = Math.min(1.6, kart.driftCharge + dt);

  const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 260);
  const steerRate = kart.drifting ? 2.65 : 2.05;
  if (!spinning) {
    kart.heading += control.steer * steerRate * (0.35 + 0.65 * speedFactor) * dt *
      (forwardSpeed < -5 ? -1 : 1);
  } else {
    kart.heading += dt * 9;
  }

  const near = nearestSample(kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  const onShortcut = distanceToShortcut(kart.x, kart.y) < SHORTCUT.width / 2;
  kart.offTrack = near.distance > TRACK_WIDTH / 2 - 6 && !onShortcut;

  let topSpeed = boosting ? BOOST_TOP_SPEED : BASE_TOP_SPEED * kart.def.skill;
  if (kart.offTrack) topSpeed = Math.min(topSpeed, 205);
  if (spinning) topSpeed = 0;

  if (control.throttle && !spinning) {
    const accel = boosting ? 560 : 355;
    forwardSpeed += accel * dt * Math.max(0, 1 - forwardSpeed / (topSpeed * 1.12));
  }
  if (control.brake && !spinning) {
    forwardSpeed -= (forwardSpeed > 12 ? 520 : 190) * dt;
    forwardSpeed = Math.max(forwardSpeed, -135);
  }
  if (!control.throttle && !boosting) forwardSpeed -= forwardSpeed * 0.55 * dt;
  if (kart.offTrack && forwardSpeed > topSpeed) forwardSpeed -= 420 * dt;
  if (spinning) forwardSpeed -= forwardSpeed * 3.2 * dt;

  const grip = kart.drifting ? 2.1 : 9.5;
  lateralSpeed -= lateralSpeed * Math.min(1, grip * dt);
  if (kart.drifting) lateralSpeed += kart.driftDirection * forwardSpeed * 0.32 * dt;

  const newForwardX = Math.cos(kart.heading);
  const newForwardY = Math.sin(kart.heading);
  kart.vx = newForwardX * forwardSpeed - newForwardY * lateralSpeed;
  kart.vy = newForwardY * forwardSpeed + newForwardX * lateralSpeed;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.speed = forwardSpeed;

  if ((kart.drifting && forwardSpeed > 200) || (kart.offTrack && Math.abs(forwardSpeed) > 90)) {
    kart.smoke.push({
      x: kart.x - newForwardX * 26,
      y: kart.y - newForwardY * 26,
      bornAt: now,
      dirt: kart.offTrack
    });
    if (kart.smoke.length > 42) kart.smoke.shift();
  }
  kart.smoke = kart.smoke.filter((puff) => now - puff.bornAt < 0.65);
}

export function resolveKartCollisions(karts) {
  for (let i = 0; i < karts.length; i += 1) {
    for (let j = i + 1; j < karts.length; j += 1) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      const minDistance = 46;
      if (distance > 0.01 && distance < minDistance) {
        const push = (minDistance - distance) / 2;
        const nx = dx / distance;
        const ny = dy / distance;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const bump = 55;
        a.vx -= nx * bump;
        a.vy -= ny * bump;
        b.vx += nx * bump;
        b.vy += ny * bump;
      }
    }
  }
}

export function spinKartOnce(kart, now) {
  if (now < kart.shieldUntil || now < kart.spinUntil) return false;
  kart.spinUntil = now + 1.15;
  kart.drifting = false;
  kart.driftCharge = 0;
  return true;
}

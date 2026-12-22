// Real lap counting: ordered check gates, then a segment test across the finish line.

import {
  CENTERLINE, SAMPLE_COUNT, CHECKPOINT_INDICES, FINISH_INDEX, TOTAL_LAPS, TRACK_WIDTH
} from "./track-layout.js";

function segmentsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
  const d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
    ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function gateSegment(index) {
  const p = CENTERLINE[((index % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT];
  const half = TRACK_WIDTH / 2 + 110;
  return {
    ax: p.x - p.normalX * half,
    ay: p.y - p.normalY * half,
    bx: p.x + p.normalX * half,
    by: p.y + p.normalY * half,
    heading: p.heading
  };
}

export const FINISH_GATE = gateSegment(FINISH_INDEX);
export const CHECKPOINT_GATES = CHECKPOINT_INDICES.map(gateSegment);

function crossedForward(kart, prevX, prevY, gate) {
  if (!segmentsCross(prevX, prevY, kart.x, kart.y, gate.ax, gate.ay, gate.bx, gate.by)) {
    return false;
  }
  const travel = Math.atan2(kart.y - prevY, kart.x - prevX);
  let diff = travel - gate.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) < Math.PI / 2;
}

// Fallback for grass and shortcut lines that pass beside a gate segment:
// the kart's nearest centreline sample stepping past the gate still counts,
// as long as the kart is near the circuit and moving with the race.
function sampleSteppedPast(kart, gateIndex) {
  const before = ((gateIndex - kart.prevSampleIndex) % SAMPLE_COUNT + SAMPLE_COUNT) %
    SAMPLE_COUNT;
  const after = ((kart.sampleIndex - gateIndex) % SAMPLE_COUNT + SAMPLE_COUNT) %
    SAMPLE_COUNT;
  if (before > 40 || after > 40) return false;
  const p = CENTERLINE[gateIndex];
  return Math.hypot(kart.x - p.x, kart.y - p.y) < 300;
}

export function updateLapTiming(kart, prevX, prevY, raceClock) {
  if (kart.finishedAt) return null;
  if (kart.prevSampleIndex === undefined) kart.prevSampleIndex = kart.sampleIndex;
  const gate = CHECKPOINT_GATES[kart.nextCheckpoint];
  if (gate && (crossedForward(kart, prevX, prevY, gate) ||
      sampleSteppedPast(kart, CHECKPOINT_INDICES[kart.nextCheckpoint]))) {
    kart.nextCheckpoint += 1;
  }
  const crossedFinish = kart.nextCheckpoint >= CHECKPOINT_GATES.length &&
    (crossedForward(kart, prevX, prevY, FINISH_GATE) ||
      sampleSteppedPast(kart, FINISH_INDEX));
  kart.prevSampleIndex = kart.sampleIndex;
  if (crossedFinish) {
    const lapTime = raceClock - kart.lapStartedAt;
    kart.lapTimes.push(lapTime);
    kart.lapStartedAt = raceClock;
    kart.nextCheckpoint = 0;
    if (kart.lap >= TOTAL_LAPS) {
      kart.finishedAt = raceClock;
      return "finished";
    }
    kart.lap += 1;
    return kart.lap === TOTAL_LAPS ? "final-lap" : "lap";
  }
  const headingHere = CENTERLINE[kart.sampleIndex].heading;
  let diff = kart.heading - headingHere;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  kart.wrongWay = Math.abs(diff) > 2.2 && kart.speed > 60;
  return null;
}

export function computeProgress(kart) {
  const lapPart = (Math.min(kart.lap, TOTAL_LAPS) - 1) * SAMPLE_COUNT;
  const samplePart = ((kart.sampleIndex - FINISH_INDEX) % SAMPLE_COUNT + SAMPLE_COUNT) %
    SAMPLE_COUNT;
  // Just after the start, crossing the line wraps the sample count; keep it ahead.
  const startWrap = kart.lap === 1 && kart.nextCheckpoint === 0 && samplePart < 200
    ? SAMPLE_COUNT : 0;
  kart.progress = lapPart + samplePart + startWrap + kart.nextCheckpoint * 0.001;
  // Once finished, only the finish time orders a kart, never where it rolls to.
  if (kart.finishedAt) kart.progress = 100000 - kart.finishedAt * 10;
  return kart.progress;
}

export function rankKarts(karts) {
  const ordered = [...karts].sort((a, b) => computeProgress(b) - computeProgress(a));
  ordered.forEach((kart, index) => {
    kart.racePosition = index + 1;
  });
  return ordered;
}

export function formatRaceTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--.-";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  const whole = Math.floor(rest);
  const tenth = Math.floor((rest - whole) * 10);
  return minutes + ":" + String(whole).padStart(2, "0") + "." + tenth;
}

export function ordinal(position) {
  if (position === 1) return "1st";
  if (position === 2) return "2nd";
  if (position === 3) return "3rd";
  return position + "th";
}

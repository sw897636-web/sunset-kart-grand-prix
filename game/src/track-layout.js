// Sunset Bay Circuit: one hand-made closed loop, its grid, item rows and shortcut.

export const TRACK_WIDTH = 168;
export const TOTAL_LAPS = 5;

const CONTROL_POINTS = [
  [620, 1290], [1120, 1290], [1580, 1250], [1940, 1090],
  [2090, 770], [1990, 470], [1660, 335], [1210, 430],
  [860, 325], [530, 425], [385, 710], [425, 1030]
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
  ];
}

export function buildCenterline(samplesPerSegment = 50) {
  const points = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i += 1) {
    const p0 = CONTROL_POINTS[(i + n - 1) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < samplesPerSegment; s += 1) {
      const [x, y] = catmullRom(p0, p1, p2, p3, s / samplesPerSegment);
      points.push({ x, y });
    }
  }
  for (let i = 0; i < points.length; i += 1) {
    const next = points[(i + 1) % points.length];
    const prev = points[(i + points.length - 1) % points.length];
    points[i].heading = Math.atan2(next.y - prev.y, next.x - prev.x);
    points[i].normalX = -Math.sin(points[i].heading);
    points[i].normalY = Math.cos(points[i].heading);
  }
  return points;
}

export const CENTERLINE = buildCenterline();
export const SAMPLE_COUNT = CENTERLINE.length;
// The finish line sits on the south straight so the grid forms up behind it.
export const FINISH_INDEX = 78;

// Eight check gates spread around the loop; a lap only counts in order.
export const CHECKPOINT_INDICES = [152, 227, 302, 377, 452, 527, 592, 52];

// The risky inside line at the west hairpin: a narrow dirt cut with a boost pad.
export const SHORTCUT = {
  fromIndex: 468,
  toIndex: 545,
  width: 74,
  boostPadAt: 0.55
};

export function pointAt(index, lateral = 0) {
  const wrapped = ((Math.round(index) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
  const p = CENTERLINE[wrapped];
  return {
    x: p.x + p.normalX * lateral,
    y: p.y + p.normalY * lateral,
    heading: p.heading,
    index: wrapped
  };
}

export function shortcutPoint(t) {
  const a = CENTERLINE[SHORTCUT.fromIndex];
  const b = CENTERLINE[SHORTCUT.toIndex];
  const midX = (a.x + b.x) / 2 + 150;
  const midY = (a.y + b.y) / 2;
  const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX + t * t * b.x;
  const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * midY + t * t * b.y;
  return { x, y };
}

export function distanceToShortcut(x, y) {
  let best = Infinity;
  for (let i = 0; i <= 24; i += 1) {
    const p = shortcutPoint(i / 24);
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < best) best = d;
  }
  return best;
}

// Two staggered columns behind the finish line, pole position on the inside.
export function gridPlacement(slot) {
  const row = Math.floor(slot / 2);
  const column = slot % 2;
  const index = FINISH_INDEX - 12 - row * 11;
  const lateral = column === 0 ? -38 : 38;
  return pointAt(index, lateral);
}

// Three rows of five item boxes, each row spanning the racing surface.
export function itemBoxRows() {
  const rows = [128, 318, 505];
  const boxes = [];
  for (const index of rows) {
    for (const lateral of [-58, -29, 0, 29, 58]) {
      const p = pointAt(index, lateral);
      boxes.push({ x: p.x, y: p.y, index, active: true, respawnAt: 0, spin: index + lateral });
    }
  }
  return boxes;
}

// Boost pads reward the brave line out of the east sweeper and the hairpin cut.
export function boostPads() {
  const pads = [];
  for (const [index, lateral] of [[205, -34], [392, 30]]) {
    const p = pointAt(index, lateral);
    pads.push({ x: p.x, y: p.y, heading: p.heading });
  }
  const cut = shortcutPoint(SHORTCUT.boostPadAt);
  const after = shortcutPoint(SHORTCUT.boostPadAt + 0.05);
  pads.push({ x: cut.x, y: cut.y, heading: Math.atan2(after.y - cut.y, after.x - cut.x) });
  return pads;
}

export function nearestSample(x, y, hintIndex) {
  let bestIndex = hintIndex;
  let bestDistance = Infinity;
  for (let offset = -28; offset <= 48; offset += 1) {
    const index = ((hintIndex + offset) % SAMPLE_COUNT + SAMPLE_COUNT) % SAMPLE_COUNT;
    const p = CENTERLINE[index];
    const d = (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y);
    if (d < bestDistance) {
      bestDistance = d;
      bestIndex = index;
    }
  }
  return { index: bestIndex, distance: Math.sqrt(bestDistance) };
}

export function curvatureAt(index) {
  const a = CENTERLINE[((index % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT].heading;
  const b = CENTERLINE[(((index + 26) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT].heading;
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

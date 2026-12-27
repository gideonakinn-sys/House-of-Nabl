const AXIS = 310;
const WAIST_Y = 375;
const HIP_Y = 440;
const CROTCH_Y = 512;
const KNEE_Y = 669;
const ANKLE_Y = 850;
const ARMPIT = [73, 320];
const SHOULDER = [101, 226];
const BICEP_RADIUS = 19;
const BICEP_Y = 318;
const WRIST_Y = 476;
const ARM_CLEARANCE = 8;
const HAND_CLEARANCE = 20;

const PARTS = [
  { part: 'neck', points: [[27, 150], [27, 160], [27, 174], [29, 182], [36, 189], [62, 204], [84, 212], [93, 217], [101, 226]] },
  { part: 'armOuter', isJoined: true, points: [[101, 226], [107, 242], [110, 256], [109, 272], [108, 286], [112, 304], [113.5, 328], [115.5, 348], [119.5, 362], [123, 374], [126.5, 398], [127, 430], [127, 458], [129.5, 476]] },
  { part: 'hand', isJoined: true, points: [[129.5, 476], [129, 494], [131, 512], [132.5, 526], [123, 547.5], [111, 558], [99, 561.5]] },
  { part: 'hand', points: [[99, 561.5], [100.5, 553.5], [106, 548], [114.5, 537], [115.6, 522], [113.5, 518]] },
  { part: 'hand', points: [[113.5, 518], [109.5, 518], [105, 534], [101, 538], [97, 535]] },
  { part: 'hand', points: [[97, 535], [99, 517], [100.3, 497], [107.3, 485], [108, 476]] },
  { part: 'armInner', isJoined: true, points: [[108, 476], [101.5, 456], [94, 434], [88.5, 417], [84, 396], [81.7, 382], [81.5, 358], [78, 338], [73, 320]] },
  { part: 'side', points: [[73, 320], [66, 338], [63, 356], [64, 372], [67.5, 392], [68, 411], [72, 428], [75, 453], [80, 480], [82, 510], [81.5, 528], [76, 579], [69, 610], [62.5, 640], [61.5, 664], [62, 686], [67, 708], [68.2, 730], [66.5, 752], [57.5, 795], [49, 828], [46, 850]] },
  { part: 'foot', isJoined: true, points: [[46, 850], [46, 864], [49, 882], [61, 895], [61, 905], [47, 910], [31, 910], [23.5, 910.5], [16, 902]] },
  { part: 'inner', points: [[16, 902], [15.5, 854], [22, 836], [20.5, 786], [14, 749], [14.2, 733], [18.5, 694], [10.5, 663], [9, 600], [3, 548], [2.8, 516], [0, 512]] },
];

const HEAD = [[0, 62], [19, 66.4], [29, 74], [35, 85], [36.8, 100], [36.8, 112], [41.5, 115], [41, 126], [37, 138], [32, 141.5], [30.5, 150], [27, 157], [18, 163], [0, 165]];
const SIDE = PARTS.find((item) => item.part === 'side').points;
const INNER = PARTS.find((item) => item.part === 'inner').points.slice().reverse();
const ARM_INNER = PARTS.find((item) => item.part === 'armInner').points;

const JOINTS = {
  shoulder: [88, 226],
  elbow: [102, 367],
  wrist: [118.7, 487],
  hip: [60, 487],
};

const REFERENCE = {
  head: { cm: 57, min: 0.9, max: 1.12, follow: 0 },
  neck: { cm: 39, min: 0.8, max: 1.4, follow: 0.6 },
  shoulder: { cm: 46, min: 0.82, max: 1.3, follow: 0.35 },
  chest: { cm: 100, min: 0.75, max: 1.6, follow: 0.8 },
  bicep: { cm: 33, min: 0.7, max: 1.6, follow: 0.7 },
  wrist: { cm: 17.5, min: 0.75, max: 1.4, follow: 0.4 },
  waist: { cm: 84, min: 0.75, max: 1.7, follow: 0.9 },
  hip: { cm: 96, min: 0.75, max: 1.6, follow: 0.8 },
  bottom: { cm: 100, min: 0.75, max: 1.6, follow: 0.8 },
  thigh: { cm: 57, min: 0.7, max: 1.55, follow: 0.7 },
  knee: { cm: 39, min: 0.75, max: 1.5, follow: 0.5 },
  ankle: { cm: 24, min: 0.75, max: 1.4, follow: 0.4 },
  outseam: { cm: 106, min: 0.88, max: 1.12, follow: 0 },
};

const NEIGHBOURS = {
  shoulder: ['chest'],
  chest: ['shoulder', 'waist'],
  waist: ['chest', 'hip'],
  hip: ['waist', 'bottom'],
  bottom: ['hip', 'thigh'],
  thigh: ['bottom', 'knee'],
};
const BLEND = 0.35;

const GIRTHS = ['neck', 'chest', 'bicep', 'waist', 'hip', 'bottom', 'thigh', 'knee'];
const SIDES = { head: -1, neck: 1, shoulder: -1, chest: -1, bicep: 1, wrist: 1, waist: 1, hip: -1, bottom: 1, thigh: -1, knee: 1, ankle: -1, shorts: -1, outseam: 1, inseam: 1 };

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function interpolate(stops, at) {
  if (at <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i += 1) {
    const [x0, y0] = stops[i - 1];
    const [x1, y1] = stops[i];
    if (at <= x1) return y0 + ((y1 - y0) * (at - x0)) / (x1 - x0);
  }
  return stops[stops.length - 1][1];
}

function widthAt(points, y) {
  return interpolate(points.map(([dx, py]) => [py, dx]), y);
}

export function getShape(values) {
  const factor = (id) => clamp(values[id] / REFERENCE[id].cm, REFERENCE[id].min, REFERENCE[id].max);
  const known = GIRTHS.filter((id) => typeof values[id] === 'number');
  const build = known.length ? known.reduce((sum, id) => sum + factor(id), 0) / known.length : 1;
  const shape = {};
  Object.keys(REFERENCE).forEach((id) => {
    shape[id] = typeof values[id] === 'number' ? factor(id) : 1 + (build - 1) * REFERENCE[id].follow;
  });
  const blended = { ...shape };
  Object.keys(NEIGHBOURS).forEach((id) => {
    const near = NEIGHBOURS[id];
    const average = near.reduce((sum, key) => sum + shape[key], 0) / near.length;
    blended[id] = shape[id] * (1 - BLEND) + average * BLEND;
  });
  return blended;
}

function createWarp(shape) {
  const sideStops = [[ARMPIT[1], shape.chest], [WAIST_Y, shape.waist], [HIP_Y, shape.hip], [500, shape.bottom], [560, shape.thigh], [KNEE_Y, shape.knee], [760, (shape.knee + shape.ankle) / 2], [ANKLE_Y, shape.ankle]];
  const inner = (y) => (y <= CROTCH_Y ? 0 : widthAt(INNER, y));
  const side = (dx, y) => inner(y) + (dx - inner(y)) * interpolate(sideStops, y);
  const sideAt = (y) => side(widthAt(SIDE, y), y);
  const legY = (y) => (y <= HIP_Y ? y : HIP_Y + (y - HIP_Y) * shape.outseam);
  const footY = (y) => legY(ANKLE_Y) + (y - ANKLE_Y);

  const armFactor = (y) => interpolate([[BICEP_Y, shape.bicep], [WRIST_Y, shape.wrist]], y);
  const armRadius = (y) => interpolate([[BICEP_Y, BICEP_RADIUS], [WAIST_Y, 20.5], [WRIST_Y, 11]], y);
  const base = ARMPIT[0] * (shape.chest - 1) + BICEP_RADIUS * (shape.bicep - 1);
  const swing = (y) => clamp((y - ARMPIT[1]) / (WRIST_Y - ARMPIT[1]), 0, 1);
  const innerEdge = (dx, y) => dx + base - armRadius(y) * (armFactor(y) - 1);
  const widest = Math.max(...[HIP_Y, 460, 480, 500, 520, 540, 560].map(sideAt));
  const needs = ARM_INNER.slice(0, -2).map(([dx, y]) => {
    const clear = y === WRIST_Y ? widest + HAND_CLEARANCE : sideAt(y) + ARM_CLEARANCE;
    return (clear - innerEdge(dx, y)) / swing(y);
  });
  const extra = Math.max(0, ...needs);
  const armShift = (y) => base + extra * swing(y);

  const shoulder = SHOULDER[0] * shape.shoulder;
  const neck = 29 * shape.neck;
  const armOuter = (dx, y) => {
    const free = armShift(y) + armRadius(y) * (armFactor(y) - 1);
    return dx + interpolate([[SHOULDER[1], shoulder - SHOULDER[0]], [300, free]], y);
  };

  const parts = {
    neck: ([dx, y]) => (dx <= 29
      ? [dx * (1 + (shape.neck - 1) * clamp((y - 148) / 22, 0, 1)), y]
      : [neck + ((dx - 29) / (SHOULDER[0] - 29)) * (shoulder - neck), y]),
    armOuter: ([dx, y]) => [armOuter(dx, y), y],
    armInner: ([dx, y]) => [y === ARMPIT[1] ? dx * shape.chest : innerEdge(dx, y) + extra * swing(y), y],
    hand: ([dx, y]) => {
      const edge = armRadius(WRIST_Y) * (shape.wrist - 1);
      return [dx + armShift(WRIST_Y) + interpolate([[108, -edge], [129.5, edge]], dx), y];
    },
    side: ([dx, y]) => [side(dx, y), legY(y)],
    foot: ([dx, y]) => [dx + (sideAt(ANKLE_Y) - 46) * clamp((dx - 16) / 30, 0, 1), footY(y)],
    inner: ([dx, y]) => [dx, y > ANKLE_Y ? footY(y) : legY(y)],
  };

  return { parts, sideAt, legY, footY, inner, armShift, shoulder };
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function smooth(points, isStart) {
  const curves = points.slice(0, -1).map((p1, i) => {
    const p0 = points[Math.max(i - 1, 0)];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    return 'C' + [
      p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
      p2[0], p2[1],
    ].map(round).join(' ');
  });
  return (isStart ? 'M' + round(points[0][0]) + ' ' + round(points[0][1]) : '') + curves.join('');
}

function mirror(points, side) {
  return points.map(([dx, y]) => [AXIS + dx * side, y]);
}

function getBodyPath(warp) {
  const runs = [];
  PARTS.forEach(({ part, points, isJoined }) => {
    const moved = points.map(warp.parts[part]);
    if (isJoined && runs.length) moved[0] = runs[runs.length - 1][runs[runs.length - 1].length - 1];
    runs.push(moved);
  });
  const right = runs.map((run) => mirror(run, 1));
  const left = runs.map((run) => mirror(run, -1).reverse()).reverse();
  return right.concat(left).map((run, i) => smooth(run, i === 0)).join('') + 'Z';
}

function getHeadPath(shape) {
  const half = HEAD.map(([dx, y]) => [dx * shape.head, 119 + (y - 119) * (1 + (shape.head - 1) / 2)]);
  const loop = mirror(half, 1).concat(mirror(half, -1).reverse().slice(1, -1));
  const count = loop.length;
  const curves = loop.map((p1, i) => {
    const p0 = loop[(i - 1 + count) % count];
    const p2 = loop[(i + 1) % count];
    const p3 = loop[(i + 2) % count];
    return 'C' + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(round).join(' ');
  });
  return 'M' + loop[0].map(round).join(' ') + curves.join('') + 'Z';
}

function getJoints(shape, warp) {
  const legJoint = (y) => [(warp.inner(y) + warp.sideAt(y)) / 2, warp.legY(y)];
  const ankle = legJoint(ANKLE_Y);
  return {
    shoulder: [JOINTS.shoulder[0] * shape.shoulder, JOINTS.shoulder[1]],
    elbow: [JOINTS.elbow[0] + warp.armShift(JOINTS.elbow[1]), JOINTS.elbow[1]],
    wrist: [JOINTS.wrist[0] + warp.armShift(WRIST_Y), JOINTS.wrist[1]],
    hip: [JOINTS.hip[0] * shape.hip, warp.legY(JOINTS.hip[1])],
    knee: legJoint(KNEE_Y),
    ankle,
    foot: [ankle[0], warp.footY(903)],
  };
}

function getGuidePaths(joints, warp) {
  const both = (draw) => draw(1) + draw(-1);
  const at = ([dx, y], side) => round(AXIS + dx * side) + ' ' + round(y);
  const across = (y) => 'M20 ' + round(y) + ' H600';
  const down = (dx, from, to) => both((side) => 'M' + round(AXIS + dx * side) + ' ' + from + ' V' + round(to));
  const steps = Array.from({ length: 11 }, (_, i) => i * 5);
  const { shoulder, elbow, wrist, hip, knee, ankle, foot } = joints;
  return {
    across: [62, 112, 172, shoulder[1], elbow[1], wrist[1], knee[1], ankle[1], foot[1]].map(across).join(''),
    hatch: steps.map((step) => across(shoulder[1] + 12 + step) + across(elbow[1] + 10 + step)).join('')
      + steps.slice(0, 4).map((step) => across(hip[1] + 16 + step)).join(''),
    down: down(shoulder[0], 120, elbow[1]) + down(wrist[0], wrist[1], knee[1] + 110)
      + steps.slice(0, 6).map((step) => down(warp.sideAt(500) - 22 + step * 1.4, HIP_Y + 30, knee[1] + 130)).join(''),
    bones: 'M' + at(shoulder, -1) + ' L' + at(shoulder, 1)
      + both((side) => 'M' + [shoulder, elbow, wrist].map((joint) => at(joint, side)).join(' L') + 'M' + [hip, knee, ankle, foot].map((joint) => at(joint, side)).join(' L')),
  };
}

function getRings(shape, warp) {
  const leg = (y) => {
    const inner = warp.inner(y);
    const outer = warp.sideAt(y);
    return { center: (inner + outer) / 2, radius: (outer - inner) / 2 };
  };
  const thigh = leg(560);
  const knee = leg(KNEE_Y);
  const ankle = leg(844);
  return {
    head: [AXIS, 98, 36.8 * shape.head, 7],
    neck: [AXIS, 172, 27 * shape.neck, 5],
    chest: [AXIS, 288, 72 * shape.chest, 10],
    bicep: [AXIS + 94.5 + warp.armShift(BICEP_Y), BICEP_Y, BICEP_RADIUS * shape.bicep, 5],
    wrist: [AXIS + 118.7 + warp.armShift(WRIST_Y), WRIST_Y, 11.3 * shape.wrist, 3],
    waist: [AXIS, WAIST_Y, warp.sideAt(WAIST_Y), 9],
    hip: [AXIS, HIP_Y, warp.sideAt(HIP_Y), 10],
    bottom: [AXIS, warp.legY(500), warp.sideAt(500), 10],
    thigh: [AXIS - thigh.center, warp.legY(560), thigh.radius, 7],
    knee: [AXIS + knee.center, warp.legY(KNEE_Y), knee.radius, 6],
    ankle: [AXIS - ankle.center, warp.legY(844), ankle.radius, 4],
  };
}

function getLines(warp) {
  const along = (from, to, side) => {
    const ys = [from].concat(SIDE.map(([, y]) => y).filter((y) => y > from && y < to), to);
    return smooth(mirror(ys.map((y) => [warp.sideAt(y) + 6, warp.legY(y)]), side), true);
  };
  const { shoulder } = warp;
  return {
    shoulder: 'M' + (AXIS - shoulder) + ' 226 Q' + AXIS + ' 200 ' + (AXIS + shoulder) + ' 226',
    shorts: along(WAIST_Y, 650, -1),
    outseam: along(WAIST_Y, ANKLE_Y, 1),
    inseam: 'M' + AXIS + ' ' + warp.legY(516) + ' V' + warp.legY(ANKLE_Y),
  };
}

const RING_VIEWS = {
  head: [190, 150], neck: [170, 120], chest: [260, 170], bicep: [150, 130], wrist: [140, 120], waist: [240, 160],
  hip: [240, 160], bottom: [240, 160], thigh: [200, 150], knee: [170, 130], ankle: [150, 120],
};

function getGeometry(shape, warp, rings) {
  const boxAround = (x, y, w, h) => [x - w / 2, y - h / 2, w, h];
  const geometry = {};
  Object.keys(rings).forEach((id) => {
    const [x, y, rx] = rings[id];
    const [w, h] = RING_VIEWS[id];
    geometry[id] = { anchor: [x + rx * SIDES[id], y], side: SIDES[id], box: boxAround(x, y, Math.max(w, rx * 2 + 90), h) };
  });

  const legs = warp.footY(925) - 350;
  geometry.shoulder = { anchor: [AXIS - warp.shoulder, 226], side: -1, box: boxAround(AXIS, 228, Math.max(300, warp.shoulder * 2 + 96), 180) };
  geometry.shorts = { anchor: [AXIS - warp.sideAt(530) - 6, warp.legY(530)], side: -1, box: boxAround(AXIS - 25, warp.legY(515), 290, 320) };
  geometry.outseam = { anchor: [AXIS + warp.sideAt(760) + 6, warp.legY(760)], side: 1, box: [AXIS - 165, 350, 330, legs] };
  geometry.inseam = { anchor: [AXIS, warp.legY(830)], side: 1, box: [AXIS - 140, 480, 280, legs - 130] };

  const reach = 134 + warp.armShift(WRIST_Y);
  const overview = [AXIS - reach, 58, reach * 2, warp.footY(914) - 58];
  return { marks: geometry, overview };
}

export function measureFigure(shape) {
  const warp = createWarp(shape);
  return getGeometry(shape, warp, getRings(shape, warp));
}

export function drawFigure(svg, shape) {
  const warp = createWarp(shape);
  const rings = getRings(shape, warp);
  const lines = getLines(warp);
  const body = getBodyPath(warp);

  const joints = getJoints(shape, warp);
  const guides = getGuidePaths(joints, warp);
  svg.querySelector('[data-shape="body"]').setAttribute('d', body);
  svg.querySelector('[data-shape="head"]').setAttribute('d', getHeadPath(shape));
  Object.keys(guides).forEach((key) => svg.querySelector('[data-guide="' + key + '"]').setAttribute('d', guides[key]));
  svg.querySelectorAll('[data-joint]').forEach((el) => {
    const [dx, y] = joints[el.dataset.joint];
    el.setAttribute('transform', 'translate(' + round(AXIS + dx * Number(el.dataset.side)) + ' ' + round(y) + ')');
  });

  svg.querySelectorAll('.measure__mark').forEach((mark) => {
    const id = mark.dataset.mark;
    const front = mark.querySelector('[data-line="front"]');
    if (lines[id]) {
      front.setAttribute('d', lines[id]);
      return;
    }
    const [x, y, rx, ry, turn] = rings[id];
    const arc = (sweep) => 'M' + (x - rx) + ' ' + y + ' A' + rx + ' ' + ry + ' 0 0 ' + sweep + ' ' + (x + rx) + ' ' + y;
    front.setAttribute('d', arc(0));
    mark.querySelector('[data-line="back"]').setAttribute('d', arc(1));
    if (turn) mark.setAttribute('transform', 'rotate(' + turn + ' ' + x + ' ' + y + ')');
  });
  return getGeometry(shape, warp, rings);
}

function createJoint(name, side) {
  return '<g data-joint="' + name + '" data-side="' + side + '"><circle class="measure__joint-ring" r="8" /><circle class="measure__joint" r="2.8" /></g>';
}

function createFade(id, isVertical) {
  const direction = isVertical ? 'x1="0" x2="0" y1="100" y2="820"' : 'x1="20" x2="600" y1="0" y2="0"';
  return [
    '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" ' + direction + '>',
      '<stop offset="0" stop-color="#1C1917" stop-opacity="0" /><stop offset="0.35" stop-color="#1C1917" /><stop offset="0.65" stop-color="#1C1917" /><stop offset="1" stop-color="#1C1917" stop-opacity="0" />',
    '</linearGradient>',
  ].join('');
}

export function createFigure(ids) {
  const joints = ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle', 'foot'];
  return [
    '<svg class="measure__figure" aria-hidden="true">',
      '<defs>' + createFade('measure-fade-x', false) + createFade('measure-fade-y', true) + '</defs>',
      '<path class="measure__skin" data-shape="body" />',
      '<path class="measure__skin" data-shape="head" />',
      '<g class="measure__guides">',
        '<path class="measure__guide measure__guide--hatch" data-guide="hatch" stroke="url(#measure-fade-x)" />',
        '<path class="measure__guide" data-guide="across" stroke="url(#measure-fade-x)" />',
        '<path class="measure__guide measure__guide--hatch" data-guide="down" stroke="url(#measure-fade-y)" />',
        '<path class="measure__guide" data-guide="bones" stroke="#1C1917" />',
        joints.map((name) => createJoint(name, 1) + createJoint(name, -1)).join(''),
      '</g>',
      ids.map((id) => [
        '<g class="measure__mark" data-mark="' + id + '">',
          '<path class="measure__line measure__line--back" data-line="back" />',
          '<path class="measure__line" data-line="front" />',
        '</g>',
      ].join('')).join(''),
    '</svg>',
  ].join('');
}

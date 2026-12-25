// The people in the drill animations: two players in gi, seen from the side, drawn around the
// skeleton in pose.mjs. Every shape is a plain polygon, so the app (shared/.../drills/Figures.kt)
// can build exactly the same ones; build.mjs writes some of them to a fixture the Kotlin test
// compares against. Change one side, change the other.
import { BONES, MAT, joints } from './pose.mjs';

const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const len = (a) => Math.hypot(a[0], a[1]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
/** A quarter turn clockwise on screen: for "up" it gives "right". */
const perp = (a) => [-a[1], a[0]];
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const dir = (d) => [Math.cos(rad(d)), Math.sin(rad(d))];
const rot = (v, d) => {
  const c = Math.cos(rad(d));
  const s = Math.sin(rad(d));
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const sign = (x) => (x < 0 ? -1 : 1);

/** You in a blue gi with a black belt, your partner in white with a purple one. */
export const LOOKS = {
  a: {
    gi: '#2C5FA6', shade: '#224D89', far: '#1F4579', farShade: '#1A3A66', edge: '#0F2747',
    skin: '#E2AE88', skinShade: '#C48D68', skinFar: '#C2916D', skinEdge: '#9C6B4A',
    hair: '#3A2A1F', belt: '#1C1C1C', beltTip: '#B3261E',
  },
  b: {
    gi: '#F7F7F4', shade: '#DCDDD7', far: '#CFD1CB', farShade: '#BFC1BB', edge: '#7C828A',
    skin: '#A9734F', skinShade: '#8B5B3D', skinFar: '#93613F', skinEdge: '#6B442C',
    hair: '#1C1917', belt: '#5E3A99', beltTip: '#1C1C1C',
  },
};

export const SCENE = { wall: '#F4F2EE', mat: '#B9CFE4', matTop: '#8FB0D1', shadow: '#141E2D21', arrow: '#FF5A36' };

/**
 * Which way a figure faces: 1 when its chest is on the right of the line from hip to neck (seen
 * as if that line pointed up), -1 when on the left. Read from the body, the way a person would:
 * a knee bends toward the front of its thigh and an elbow toward the front of its forearm, so
 * each bent joint says which side is the front. Thighs that swing forward, hands working in
 * front and a forward tilt of the head count for less.
 */
export function facing(p) {
  const j = joints(p);
  const n = perp(norm(sub(j.neck, j.hip)));
  let s = 0;
  for (const [h, k, f] of [j.legN, j.legF]) {
    s += dot(sub(k, mix(h, f, 0.5)), rot(norm(sub(k, h)), -90)) / BONES.thigh;
    s += 0.5 * dot(norm(sub(k, h)), n);
  }
  for (const [sh, e, hd] of [j.armN, j.armF]) {
    s += dot(sub(e, mix(sh, hd, 0.5)), rot(norm(sub(e, sh)), 90)) / BONES.upperArm;
    s += 0.3 * dot(norm(sub(hd, sh)), n);
  }
  s += 0.3 * dot(dir(p.head), n);
  return s >= 0 ? 1 : -1;
}

/**
 * Joints bent the way no human joint bends, given which way the figure faces: the limbs whose
 * knee or elbow points backward. A drill with any of these looks broken once drawn as a person.
 */
export function bentWrong(p) {
  const j = joints(p);
  const face = facing(p);
  const wrong = [];
  for (const [key, [o, m, e]] of Object.entries({ legN: j.legN, legF: j.legF, armN: j.armN, armF: j.armF })) {
    const arm = key.startsWith('arm');
    const side = rot(norm(sub(m, o)), arm ? 90 : -90);
    const bend = dot(sub(m, mix(o, e, 0.5)), side) / (arm ? BONES.upperArm : BONES.thigh);
    if (bend * face < -0.12) wrong.push(key);
  }
  return wrong;
}

/**
 * `n` + 1 points along a circle from one angle to another (degrees, increasing), ends included.
 * A fixed count, not one worked out from the angle, so the app's Float maths gets the same points.
 */
function arcInto(out, c, r, from, to, n) {
  for (let i = 0; i <= n; i++) out.push(add(c, mul(dir(from + ((to - from) * i) / n), r)));
}

export function circle(c, r) {
  const out = [];
  arcInto(out, c, r, 0, 345, 23);
  return out;
}

/** A limb segment: two circles and the lines touching both, as one outline. */
export function capsule(p, q, r1, r2) {
  const d = len(sub(q, p));
  if (d < Math.abs(r1 - r2) + 0.01) return circle(r1 >= r2 ? p : q, Math.max(r1, r2));
  const base = deg(Math.atan2(q[1] - p[1], q[0] - p[0]));
  const a = deg(Math.acos((r1 - r2) / d));
  const out = [];
  arcInto(out, q, r2, base - a, base + a, 10);
  arcInto(out, p, r1, base + a, base + 360 - a, 12);
  return out;
}

/** A closed curve through the points (Catmull-Rom), as a polygon. */
export function smooth(points, k = 4) {
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let s = 0; s < k; s++) {
      const t = s / k;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push(
        [0, 1].map(
          (c) =>
            0.5 *
            (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 +
              (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t3),
        ),
      );
    }
  }
  return out;
}

/** Local points (x along `ax`, y along `ay`) placed in the scene around `origin`. */
const place = (origin, ax, ay, pts) => pts.map(([x, y]) => add(origin, add(mul(ax, x), mul(ay, y))));

const ellipse = (c, ax, ay, rx, ry) => {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * 2 * Math.PI;
    out.push(add(c, add(mul(ax, Math.cos(t) * rx), mul(ay, Math.sin(t) * ry))));
  }
  return out;
};

const shape = (pts, fill, edge, width) => (edge ? { pts, fill, edge, width } : { pts, fill });
const line = (pts, edge, width) => ({ pts, fill: null, edge, width, open: true });

/** Segments [from, to, r1, r2] drawn as one limb: outlines first, so joints show no seam. */
function limb(segments, fill, edge, grow = 0.6) {
  return [
    ...segments.map(([p, q, r1, r2]) => shape(capsule(p, q, r1 + grow, r2 + grow), edge)),
    ...segments.map(([p, q, r1, r2]) => shape(capsule(p, q, r1, r2), fill)),
  ];
}

// A bare foot, the ankle at the origin: x toward the toes, y toward the top of the foot.
const FOOT = [
  [-2.4, -1.4], [-1.9, -2.5], [0.5, -2.7], [4.5, -2.6], [7.8, -2.1], [9.4, -1.5], [9.9, -0.6],
  [9.4, 0.4], [7.0, 0.9], [4.0, 1.6], [1.6, 2.3], [-1.4, 1.6], [-2.4, 0.2],
];

/**
 * Where the toes point. On the mat a foot lies flat: sole down when standing or squatting, top
 * of the foot down when kneeling. In the air, or lying on the back, it points a little.
 */
export function footDirection(knee, ankle, face) {
  const s = -face;
  const shin = norm(sub(ankle, knee));
  const front = rot(shin, s * 90);
  let toes = rot(shin, s * 75);
  if (ankle[1] >= MAT - 6) {
    if (Math.abs(shin[1]) >= 0.55) toes = [sign(front[0]), 0];
    else if (front[1] > 0.3) toes = [sign(shin[0]), 0];
  }
  if (toes[1] > 0 && ankle[1] + toes[1] * 9.9 > MAT + 0.5) toes = [sign(toes[0]), 0];
  return toes;
}

function leg([h, k, a], face, look, far) {
  const cuff = mix(k, a, 0.86);
  const toes = footDirection(k, a, face);
  const top = rot(toes, -face * 90);
  const gi = far ? look.far : look.gi;
  const skin = far ? look.skinFar : look.skin;
  const out = [
    shape(smooth(place(a, toes, top, FOOT)), skin, look.skinEdge, 0.7),
    ...limb([[cuff, a, 2.3, 2.1]], skin, look.skinEdge, 0.4),
    ...limb([[h, k, 6.0, 4.9], [k, cuff, 4.9, 3.9]], gi, look.edge),
  ];
  // The hem of the trouser leg.
  const across = perp(norm(sub(a, k)));
  out.push(line([add(cuff, mul(across, 3.7)), add(cuff, mul(across, -3.7))], far ? look.farShade : look.shade, 1.1));
  return out;
}

function arm([n, e, hand], u, look, far) {
  const shoulder = sub(n, mul(u, 2));
  const wrist = mix(e, hand, 0.8);
  const along = norm(sub(hand, e));
  const gi = far ? look.far : look.gi;
  const skin = far ? look.skinFar : look.skin;
  const out = [
    shape(ellipse(add(hand, mul(along, 1.5)), along, perp(along), 3.1, 2.3), skin, look.skinEdge, 0.7),
    ...limb([[wrist, hand, 2.0, 1.9]], skin, look.skinEdge, 0.4),
    ...limb([[shoulder, e, 4.6, 4.0], [e, wrist, 4.0, 3.6]], gi, look.edge),
  ];
  const across = perp(along);
  out.push(line([add(wrist, mul(across, 3.4)), add(wrist, mul(across, -3.4))], far ? look.farShade : look.shade, 1.1));
  return out;
}

// The jacket's outline from the hip (0) to the neck (1): how far it reaches in front (chest,
// belly) and behind (back, seat), in pose units.
const FRONT = [[-0.2, 5.6], [0.0, 6.6], [0.2, 6.2], [0.45, 6.4], [0.68, 7.2], [0.88, 6.0], [1.04, 3.4]];
const BACK = [[1.06, 3.6], [0.96, 5.8], [0.78, 6.6], [0.5, 5.8], [0.22, 5.4], [-0.05, 7.2], [-0.2, 6.4]];

// A head in profile, facing +y, its centre at the origin: x up toward the crown.
const HEAD = [
  [-4.2, -3.2], [-1.6, -5.4], [1.8, -5.6], [4.6, -4.2], [6.1, -1.5], [6.2, 1.1], [4.9, 3.6],
  [2.9, 4.8], [1.5, 5.0], [0.8, 4.7], [0.2, 5.0], [-1.1, 6.0], [-1.8, 5.1], [-2.5, 5.0],
  [-3.1, 4.7], [-3.6, 4.9], [-4.6, 4.5], [-5.6, 3.7], [-5.9, 2.2], [-5.2, 0.4], [-4.3, -1.2],
];
const HAIR = [
  [4.4, 3.9], [5.9, 2.2], [6.6, -0.6], [6.0, -3.2], [4.6, -4.9], [1.8, -6.1], [-1.5, -5.9],
  [-3.9, -4.3], [-2.6, -3.5], [-0.4, -2.6], [1.6, -1.2], [2.6, 0.9], [3.4, 2.9],
];

/** The outline's reach at `t`, straight between the table's points. */
function profile(table, t) {
  const rows = [...table].sort((x, y) => x[0] - y[0]);
  for (let i = 1; i < rows.length; i++) {
    if (t <= rows[i][0]) {
      const [t0, o0] = rows[i - 1];
      const [t1, o1] = rows[i];
      return o0 + ((o1 - o0) * (t - t0)) / (t1 - t0);
    }
  }
  return rows[rows.length - 1][1];
}

function body(p, j, face, look) {
  const u = norm(sub(j.neck, j.hip));
  const f = mul(perp(u), face);
  const at = (t, off) => add(add(j.hip, mul(u, t * BONES.torso)), mul(f, off));
  const out = [];

  // Neck, under the collar.
  const hd = dir(p.head);
  out.push(...limb([[sub(j.neck, mul(u, 1.5)), add(j.neck, mul(hd, 5)), 3.0, 2.7]], look.skinShade, look.skinEdge, 0.4));

  // Jacket, with its back in shadow.
  const outline = smooth([...FRONT.map(([t, o]) => at(t, o)), ...BACK.map(([t, o]) => at(t, -o))]);
  out.push(shape(outline, look.gi, look.edge, 1.2));
  const shadow = smooth([
    ...BACK.map(([t, o]) => at(t, -o + 0.6)),
    ...[...BACK].reverse().map(([t, o]) => at(t, -o * 0.35)),
  ]);
  out.push(shape(shadow, look.shade));

  // Lapel: from behind the neck, round the front and down to the belt.
  const lapel = [];
  for (let t = 0.95; t >= 0.24; t -= 0.0875) lapel.push(at(t, 6.2 - 1.6 - 0.6 * Math.sin(Math.PI * t)));
  out.push(line([at(1.04, -3.4), at(1.02, 0), at(1.0, 2.6), ...lapel], look.shade, 2.2));

  // Belt and knot, the ends hanging the way gravity pulls.
  const fr = (t) => profile(FRONT, t) + 0.4;
  const bk = (t) => -profile(BACK, t) - 0.4;
  out.push(shape([at(0.11, bk(0.11)), at(0.11, fr(0.11)), at(0.2, fr(0.2)), at(0.2, bk(0.2))], look.belt));
  const knot = at(0.155, profile(FRONT, 0.155) + 0.6);
  const hang = norm(add(mul([0, 1], 0.75), mul(u, -0.25)));
  for (const turn of [-14, 10]) {
    const d = rot(hang, turn);
    const end = add(knot, mul(d, 5.8));
    out.push(...limb([[knot, end, 0.9, 0.8]], look.belt, look.belt, 0));
    out.push(...limb([[mix(knot, end, 0.8), end, 0.85, 0.8]], look.beltTip, look.beltTip, 0));
  }
  out.push(shape(circle(knot, 1.5), look.belt));

  // Head: face, ear, hair, eye.
  const front = mul(perp(hd), face);
  const c = j.head;
  out.push(shape(smooth(place(c, hd, front, HEAD)), look.skin, look.skinEdge, 0.7));
  out.push(shape(ellipse(add(c, add(mul(hd, -0.6), mul(front, -1.0))), hd, front, 1.9, 1.2), look.skinShade));
  out.push(shape(smooth(place(c, hd, front, HAIR)), look.hair));
  out.push(shape(circle(add(c, add(mul(hd, 1.2), mul(front, 3.9))), 0.55), '#231A14'));
  return out;
}

/** One person's shapes, in the four layers the scene interleaves with the other person's. */
export function figureParts(p, who) {
  const look = LOOKS[who];
  const j = joints(p);
  const face = facing(p);
  const u = norm(sub(j.neck, j.hip));
  return {
    far: [...leg(j.legF, face, look, true), ...arm(j.armF, u, look, true)],
    body: body(p, j, face, look),
    nearLeg: leg(j.legN, face, look, false),
    nearArm: arm(j.armN, u, look, false),
  };
}

/** A soft shadow on the mat under whatever part of a figure is near it. */
export function contactShadow(p) {
  const j = joints(p);
  const pts = [j.hip, j.neck, j.head, ...j.armN, ...j.armF, ...j.legN, ...j.legF].filter((q) => q[1] > MAT - 14);
  if (!pts.length) return null;
  const x0 = Math.min(...pts.map((q) => q[0]));
  const x1 = Math.max(...pts.map((q) => q[0]));
  return ellipse([(x0 + x1) / 2, MAT + 1.6], [1, 0], [0, 1], (x1 - x0) / 2 + 5, 2.3);
}

/** Back to front: both far sides, both bodies, then near legs and arms. Alone in a solo drill. */
export function sceneShapes(pose) {
  if (!pose.b) {
    const you = figureParts(pose.a, 'a');
    const shadow = contactShadow(pose.a);
    return [...(shadow ? [{ pts: shadow, fill: SCENE.shadow }] : []), ...you.far, ...you.body, ...you.nearLeg, ...you.nearArm];
  }
  const [back, front] = pose.front === 'b' ? ['a', 'b'] : ['b', 'a'];
  const parts = { a: figureParts(pose.a, 'a'), b: figureParts(pose.b, 'b') };
  const order = [
    [back, 'far'], [front, 'far'], [back, 'body'], [front, 'body'],
    [back, 'nearLeg'], [back, 'nearArm'], [front, 'nearLeg'], [front, 'nearArm'],
  ];
  const shadows = [contactShadow(pose.a), contactShadow(pose.b)].filter(Boolean).map((pts) => ({ pts, fill: SCENE.shadow }));
  return [...shadows, ...order.flatMap(([who, part]) => parts[who][part])];
}

/** Shapes as SVG. */
export function svgShapes(shapes) {
  const f = (n) => n.toFixed(2);
  return shapes
    .map((s) => {
      const d = s.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)},${f(y)}`).join('') + (s.open ? '' : 'Z');
      const stroke = s.edge ? ` stroke="${s.edge}" stroke-width="${s.width}" stroke-linejoin="round" stroke-linecap="round"` : '';
      return `<path d="${d}" fill="${s.fill ?? 'none'}"${stroke}/>`;
    })
    .join('');
}

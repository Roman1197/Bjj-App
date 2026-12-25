// The drill pose model, in JavaScript for the preview tool. The app has the same model in
// Kotlin (shared/.../drills/Drills.kt); the two must agree, and drills.json is what both read.
//
// A figure is seen from the side. Its pose is a hip position plus absolute segment angles in
// degrees, measured like screen coordinates: 0 points right, 90 points down, -90 points up.
// Joint positions come from those angles (forward kinematics), so interpolating angles moves
// limbs naturally and they never stretch.

export const BONES = {
  torso: 28, // hip to neck
  neck: 6, // neck to head centre
  head: 6, // head radius
  upperArm: 16,
  forearm: 15,
  thigh: 21,
  shin: 20,
};

const rad = (d) => (d * Math.PI) / 180;
const step = ([x, y], angle, length) => [x + Math.cos(rad(angle)) * length, y + Math.sin(rad(angle)) * length];

/** Joints of one figure from its pose. */
export function joints(p) {
  const hip = p.hip;
  const neck = step(hip, p.torso, BONES.torso);
  const head = step(neck, p.head, BONES.neck + BONES.head);
  const limb = (origin, [a, b], l1, l2) => {
    const mid = step(origin, a, l1);
    return [origin, mid, step(mid, b, l2)];
  };
  return {
    hip,
    neck,
    head,
    armN: limb(neck, p.armN, BONES.upperArm, BONES.forearm),
    armF: limb(neck, p.armF, BONES.upperArm, BONES.forearm),
    legN: limb(hip, p.legN, BONES.thigh, BONES.shin),
    legF: limb(hip, p.legF, BONES.thigh, BONES.shin),
  };
}

const FIELDS = ['torso', 'head'];
const PAIRS = ['armN', 'armF', 'legN', 'legF'];

/**
 * A two-bone limb aimed at a point: the angles that put its end on `to`, bending to one side
 * (`bend` 1 or -1). Out-of-reach targets get a straight limb pointing at them. This lets a
 * pose say "the hand grips here" instead of guessing angles.
 */
export const MAT = 105;

export function reach(origin, to, l1, l2, bend) {
  const dx = to[0] - origin[0];
  const dy = to[1] - origin[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const toward = Math.atan2(dy, dx);
  const spread = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const elbow = (side) => {
    const a = toward + side * spread;
    return [a, [origin[0] + Math.cos(a) * l1, origin[1] + Math.sin(a) * l1]];
  };
  // A knee or elbow never goes through the mat: if the asked-for side would, bend the other way.
  let [first, mid] = elbow(bend);
  if (mid[1] > MAT) {
    const [otherFirst, otherMid] = elbow(-bend);
    if (otherMid[1] <= MAT) [first, mid] = [otherFirst, otherMid];
  }
  const second = Math.atan2(to[1] - mid[1], to[0] - mid[0]);
  const deg = (r) => (r * 180) / Math.PI;
  return [deg(first), deg(second)];
}

/** Turns targets ({ to, bend }) and a neck point into the plain angles the model runs on. */
export function solve(p) {
  const out = { ...p };
  if (Array.isArray(p.neck)) out.torso = (Math.atan2(p.neck[1] - p.hip[1], p.neck[0] - p.hip[0]) * 180) / Math.PI;
  delete out.neck;
  const neck = step(p.hip, out.torso, BONES.torso);
  for (const key of PAIRS) {
    const v = p[key];
    if (v && !Array.isArray(v)) {
      const arm = key.startsWith('arm');
      out[key] = reach(arm ? neck : p.hip, v.to, arm ? BONES.upperArm : BONES.thigh, arm ? BONES.forearm : BONES.shin, v.bend ?? 1);
    }
  }
  return out;
}

/** A pose with only some fields set, laid over a complete one. */
export function merge(base, over = {}) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = Array.isArray(v) ? [...v] : typeof v === 'object' ? { ...v } : v;
  // A new torso angle replaces a neck point inherited from the base, and the other way round.
  if ('torso' in over) delete out.neck;
  if ('neck' in over) delete out.torso;
  return out;
}

/**
 * A step's figures: its base pose from the library, with the step's changes on top. A solo
 * drill (an exercise done alone) has no partner in its base pose or its steps: `b` is null.
 */
export function resolveStep(library, step) {
  const base = step.from ? library[step.from] : null;
  if (step.from && !base) throw new Error(`Unknown pose "${step.from}"`);
  const solo = !base?.b && !step.b;
  return {
    a: solve(merge(base?.a ?? {}, step.a)),
    b: solo ? null : solve(merge(base?.b ?? {}, step.b)),
    front: step.front ?? base?.front ?? 'a',
  };
}

/** Every field a figure needs, so a typo shows up in the preview tool, not on a phone. */
export function validatePose(p, where) {
  const problems = [];
  if (!Array.isArray(p.hip) || p.hip.length !== 2) problems.push(`${where}: hip`);
  for (const f of FIELDS) if (typeof p[f] !== 'number') problems.push(`${where}: ${f}`);
  for (const f of PAIRS) if (!Array.isArray(p[f]) || p[f].length !== 2) problems.push(`${where}: ${f}`);
  return problems;
}

/** Every point a figure occupies, for fitting the frame. */
export function extent(p) {
  const j = joints(p);
  const points = [j.hip, j.neck, ...j.armN, ...j.armF, ...j.legN, ...j.legF];
  const r = BONES.head;
  points.push([j.head[0] - r, j.head[1] - r], [j.head[0] + r, j.head[1] + r]);
  return points;
}

/**
 * One frame for a whole drill: the box around both figures in every step, padded, at the
 * player's 5:3 shape, and never below the mat. Fixed per drill, so the view doesn't jump.
 */
export function frameFor(poses, aspect = 5 / 3, pad = 10) {
  const pts = poses.flatMap((p) => [...extent(p.a), ...(p.b ? extent(p.b) : [])]);
  let x0 = Math.min(...pts.map((q) => q[0])) - pad;
  let x1 = Math.max(...pts.map((q) => q[0])) + pad;
  let y0 = Math.min(...pts.map((q) => q[1])) - pad;
  let y1 = Math.max(105 + 6, Math.max(...pts.map((q) => q[1])) + pad);
  let w = x1 - x0;
  let h = y1 - y0;
  if (w / h > aspect) {
    const grow = w / aspect - h;
    y0 -= grow; // extra room goes above: the mat stays at the bottom
    h = w / aspect;
  } else {
    const grow = h * aspect - w;
    x0 -= grow / 2;
    w = h * aspect;
  }
  return [x0, y0, w, h];
}

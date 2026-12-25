import { useEffect, useMemo, useState } from 'react';
import type { DrillPose, DrillStep } from '@bjj/shared';
import {
  MAT,
  frameFor,
  resolveStep,
  validatePose,
  type Figure,
  type Point,
  type ResolvedPose,
} from '../../../kmp/drills/pose.mjs';
import { SCENE, sceneShapes } from '../../../kmp/drills/figure.mjs';

/*
 * The drill as the app draws it: the same pose model (apps/kmp/drills/pose.mjs) and the same
 * people in gi (figure.mjs) as the phone's DrillPlayer. What the admin sees here is what ships.
 */

function path(points: Point[], open?: boolean): string {
  return (
    points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('') +
    (open ? '' : 'Z')
  );
}

/** One moment: the wall, the mat, both people (back to front) and the step's arrows. */
export function PoseSvg({
  pose,
  arrows,
  frame,
  label,
}: {
  pose: ResolvedPose;
  arrows?: Array<[number, number, number, number]>;
  frame: [number, number, number, number];
  label: string;
}) {
  const [x, y, w, h] = frame;
  const marker = `head-${label.replace(/\W/g, '')}`;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label={label}>
      <defs>
        <marker id={marker} markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 z" fill={SCENE.arrow} />
        </marker>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={SCENE.wall} />
      <rect x={x} y={MAT} width={w} height={h} fill={SCENE.mat} />
      <line x1={x} y1={MAT} x2={x + w} y2={MAT} stroke={SCENE.matTop} strokeWidth={1.2} />
      {sceneShapes(pose).map((s, i) => (
        <path
          key={i}
          d={path(s.pts, s.open)}
          fill={s.fill ?? 'none'}
          stroke={s.edge}
          strokeWidth={s.width}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {arrows?.map(([x1, y1, x2, y2], i) => (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={SCENE.arrow}
          strokeWidth={2.5}
          markerEnd={`url(#${marker})`}
        />
      ))}
    </svg>
  );
}

/** Resolves every step, or explains the first one that cannot be drawn. */
export function resolveDrill(
  poses: Record<string, DrillPose>,
  steps: DrillStep[],
): { resolved: ResolvedPose[]; frame: [number, number, number, number] } | { error: string } {
  try {
    const resolved = steps.map((s) => resolveStep(poses as never, s as never));
    const problems = resolved.flatMap((p, i) => [
      ...validatePose(p.a, `Step ${i + 1}, you (a)`),
      ...(p.b ? validatePose(p.b, `Step ${i + 1}, partner (b)`) : []),
    ]);
    if (problems.length) return { error: `Missing: ${problems.slice(0, 4).join('; ')}` };
    if (resolved.length === 0) return { error: 'No steps yet' };
    return { resolved, frame: frameFor(resolved) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = (b - a) % 360;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return a + diff * t;
}

function lerpFigure(p: Figure, q: Figure, t: number): Figure {
  const limb = (a: [number, number], b: [number, number]): [number, number] => [
    lerpAngle(a[0], b[0], t),
    lerpAngle(a[1], b[1], t),
  ];
  return {
    hip: [p.hip[0] + (q.hip[0] - p.hip[0]) * t, p.hip[1] + (q.hip[1] - p.hip[1]) * t],
    torso: lerpAngle(p.torso, q.torso, t),
    head: lerpAngle(p.head, q.head, t),
    armN: limb(p.armN, q.armN),
    armF: limb(p.armF, q.armF),
    legN: limb(p.legN, q.legN),
    legF: limb(p.legF, q.legF),
  };
}

const MOVE_MS = 700;
const HOLD_MS = 1600;

/** The animated player, with a still picture of every step underneath, like the app's. */
export function DrillPlayer({
  poses,
  steps,
  title,
}: {
  poses: Record<string, DrillPose>;
  steps: DrillStep[];
  title: string;
}) {
  const result = useMemo(() => resolveDrill(poses, steps), [poses, steps]);
  const [current, setCurrent] = useState(0);
  const [from, setFrom] = useState(0);
  const [t, setT] = useState(1);
  const [playing, setPlaying] = useState(true);
  const count = 'resolved' in result ? result.resolved.length : 0;

  useEffect(() => {
    if (current >= count) {
      setCurrent(0);
      setFrom(0);
    }
  }, [count, current]);

  useEffect(() => {
    if (from === current) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / MOVE_MS);
      setT(1 - Math.pow(1 - p, 3));
      if (p < 1) frame = requestAnimationFrame(tick);
      else setFrom(current);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, current]);

  useEffect(() => {
    if (!playing || count < 2 || from !== current) return;
    const timer = setTimeout(() => go((current + 1) % count), HOLD_MS);
    return () => clearTimeout(timer);
  });

  function go(step: number) {
    setFrom(current);
    setT(0);
    setCurrent(step);
  }

  if ('error' in result)
    return <div className="errors">This drill cannot be drawn yet. {result.error}</div>;
  const { resolved, frame } = result;
  const a = resolved[Math.min(from, count - 1)]!;
  const b = resolved[Math.min(current, count - 1)]!;
  const shown: ResolvedPose =
    from === current
      ? b
      : {
          a: lerpFigure(a.a, b.a, t),
          b: a.b && b.b ? lerpFigure(a.b, b.b, t) : (a.b ?? b.b),
          front: t < 0.5 ? a.front : b.front,
        };
  const step = steps[Math.min(current, count - 1)]!;

  return (
    <div className="stack">
      <div className="drill-stage">
        <PoseSvg
          pose={shown}
          arrows={from === current ? step.arrows : undefined}
          frame={frame}
          label={`${title}, step ${current + 1}`}
        />
      </div>
      <div className="row">
        <b style={{ color: 'var(--coral)' }}>
          Step {Math.min(current, count - 1) + 1} of {count}
        </b>
        <span className="grow" />
        <button
          className="btn btn-small"
          onClick={() => go((current - 1 + count) % count)}
          disabled={count < 2}
        >
          Previous
        </button>
        <button
          className="btn btn-small btn-primary"
          onClick={() => setPlaying((p) => !p)}
          disabled={count < 2}
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <button
          className="btn btn-small"
          onClick={() => go((current + 1) % count)}
          disabled={count < 2}
        >
          Next
        </button>
      </div>
      <p style={{ margin: 0, fontSize: 15 }}>{step.caption}</p>
      <div className="thumbs">
        {resolved.map((p, i) => (
          <button
            key={i}
            className={`thumb${i === current ? ' on' : ''}`}
            onClick={() => {
              setPlaying(false);
              go(i);
            }}
          >
            <div className="drill-stage">
              <PoseSvg pose={p} arrows={steps[i]?.arrows} frame={frame} label={`Step ${i + 1}`} />
            </div>
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

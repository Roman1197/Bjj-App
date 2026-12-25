import { useEffect, useMemo, useState } from 'react';
import type { DrillPose, DrillStep } from '@bjj/shared';
import {
  BONES,
  frameFor,
  joints,
  resolveStep,
  validatePose,
  type Figure,
  type Point,
  type ResolvedPose,
} from '../../../kmp/drills/pose.mjs';

/*
 * The drill as the app draws it: the same pose model (apps/kmp/drills/pose.mjs), the same
 * colours and layering as the phone's DrillPlayer. What the admin sees here is what ships.
 */

const LOOK = {
  a: { gi: '#1F6FEB', edge: '#0B3C8C', far: '#4A8CF0', skin: '#EDB892' },
  b: { gi: '#FFFFFF', edge: '#8D97A8', far: '#D3D9E3', skin: '#C9926E' },
};

function path(points: Point[]): string {
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function Bones({ points, color, width }: { points: Point[]; color: string; width: number }) {
  return (
    <path
      d={path(points)}
      stroke={color}
      strokeWidth={width}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function Part({
  figure,
  who,
  part,
}: {
  figure: Figure;
  who: 'a' | 'b';
  part: 'far' | 'body' | 'nearLeg' | 'nearArm';
}) {
  const j = joints(figure);
  const s = LOOK[who];
  switch (part) {
    case 'far':
      return (
        <>
          <Bones points={j.legF} color={s.edge} width={8.5} />
          <Bones points={j.legF} color={s.far} width={6.5} />
          <Bones points={j.armF} color={s.edge} width={7} />
          <Bones points={j.armF} color={s.far} width={5} />
        </>
      );
    case 'body':
      return (
        <>
          <Bones points={[j.hip, j.neck]} color={s.edge} width={13} />
          <Bones points={[j.hip, j.neck]} color={s.gi} width={11} />
          <circle cx={j.head[0]} cy={j.head[1]} r={BONES.head + 1} fill={s.edge} />
          <circle cx={j.head[0]} cy={j.head[1]} r={BONES.head} fill={s.skin} />
          <circle cx={j.hip[0]} cy={j.hip[1]} r={5} fill="#222" />
        </>
      );
    case 'nearLeg':
      return (
        <>
          <Bones points={j.legN} color={s.edge} width={9} />
          <Bones points={j.legN} color={s.gi} width={7} />
        </>
      );
    default:
      return (
        <>
          <Bones points={j.armN} color={s.edge} width={7.5} />
          <Bones points={j.armN} color={s.gi} width={5.5} />
        </>
      );
  }
}

/** Back to front: both far sides, both bodies, then near legs and arms. */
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
  const [back, front] = pose.front === 'b' ? (['a', 'b'] as const) : (['b', 'a'] as const);
  const order: Array<['a' | 'b', 'far' | 'body' | 'nearLeg' | 'nearArm']> = [
    [back, 'far'],
    [front, 'far'],
    [back, 'body'],
    [front, 'body'],
    [back, 'nearLeg'],
    [back, 'nearArm'],
    [front, 'nearLeg'],
    [front, 'nearArm'],
  ];
  const marker = `head-${label.replace(/\W/g, '')}`;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label={label}>
      <defs>
        <marker id={marker} markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 z" fill="#FF5A36" />
        </marker>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill="#FFFFFF" />
      <rect x={x} y={105} width={w} height={h} fill="#DCEBFF" />
      <line x1={x} y1={105} x2={x + w} y2={105} stroke="#B5D3FA" />
      {order.map(([who, part], i) => (
        <Part key={i} figure={pose[who]} who={who} part={part} />
      ))}
      {arrows?.map(([x1, y1, x2, y2], i) => (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="#FF5A36"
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
      ...validatePose(p.b, `Step ${i + 1}, partner (b)`),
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
          b: lerpFigure(a.b, b.b, t),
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

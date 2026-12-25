import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ContentStatus,
  type AdminDrill,
  type DrillInput,
  type DrillPose,
  type DrillStep,
} from '@bjj/shared';
import { api } from '../api';
import {
  ConfirmButton,
  Field,
  Loading,
  Pill,
  Problems,
  date,
  toast,
  useLoad,
  useSave,
  words,
} from '../components/ui';
import { DrillPlayer, PoseSvg, resolveDrill } from '../components/DrillView';

export function DrillsPage() {
  const navigate = useNavigate();
  const drills = useLoad(() => api<AdminDrill[]>('GET', '/admin/drills'), []);
  const poses = useLoad(() => api<Record<string, DrillPose>>('GET', '/admin/drills/poses'), []);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Drill animations</h1>
          <p>
            Two figures, you in blue and your partner in white, step by step. A technique shows the
            drill whose slug matches its own.
          </p>
        </div>
        <Link className="btn btn-primary" to="/drills/new">
          New drill
        </Link>
      </div>
      <div className="card">
        {!drills.data || !poses.data ? (
          <Loading error={drills.error ?? poses.error} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 150 }}>First step</th>
                  <th>Title</th>
                  <th>Kind</th>
                  <th className="num">Steps</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {drills.data.map((d) => (
                  <tr key={d.id} className="clickable" onClick={() => navigate(`/drills/${d.id}`)}>
                    <td>
                      <Thumb poses={poses.data!} steps={d.steps.slice(0, 1)} />
                    </td>
                    <td>
                      <Link to={`/drills/${d.id}`} onClick={(e) => e.stopPropagation()}>
                        <b>{d.title}</b>
                      </Link>
                      <div className="muted small">{d.slug}</div>
                    </td>
                    <td>{words(d.kind)}</td>
                    <td className="num">{d.steps.length}</td>
                    <td>
                      <Pill value={d.status} />
                    </td>
                    <td className="muted small">{date(d.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {poses.data && <BasePoses poses={poses.data} onChange={(p) => poses.setData(p)} />}
    </>
  );
}

function Thumb({ poses, steps }: { poses: Record<string, DrillPose>; steps: DrillStep[] }) {
  const result = useMemo(() => resolveDrill(poses, steps), [poses, steps]);
  if ('error' in result) return <span className="muted small">Cannot draw</span>;
  return (
    <div className="drill-stage">
      <PoseSvg pose={result.resolved[0]!} frame={result.frame} label="First step" />
    </div>
  );
}

/** A step's pose changes as JSON: everything except the caption and the base pose. */
function changesOf(step: DrillStep): string {
  const { caption: _c, from: _f, ...rest } = step;
  return Object.keys(rest).length ? JSON.stringify(rest, null, 1).replace(/\n\s*/g, ' ') : '';
}

export function DrillEditPage() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const poses = useLoad(() => api<Record<string, DrillPose>>('GET', '/admin/drills/poses'), []);
  const loaded = useLoad(
    async () => (isNew ? null : api<AdminDrill>('GET', `/admin/drills/${id}`)),
    [id],
  );
  const [form, setForm] = useState<Omit<DrillInput, 'steps'>>({
    slug: '',
    kind: 'technique',
    title: '',
    status: 'PUBLISHED',
    sortOrder: 0,
  });
  const [steps, setSteps] = useState<Array<{ from: string; caption: string; changes: string }>>([]);
  const [drill, setDrill] = useState<AdminDrill | null>(null);
  const save = useSave();

  useEffect(() => {
    const d = loaded.data;
    if (d) {
      setDrill(d);
      setForm({
        slug: d.slug,
        kind: d.kind,
        title: d.title,
        status: d.status,
        sortOrder: d.sortOrder,
      });
      setSteps(
        d.steps.map((s) => ({ from: s.from ?? '', caption: s.caption, changes: changesOf(s) })),
      );
    }
  }, [loaded.data]);

  useEffect(() => {
    if (isNew && poses.data && steps.length === 0) {
      setSteps([{ from: Object.keys(poses.data)[0] ?? '', caption: '', changes: '' }]);
    }
  }, [isNew, poses.data, steps.length]);

  // The steps as the API takes them, or the first step whose changes are not valid JSON.
  const parsed = useMemo((): { steps: DrillStep[] } | { error: string } => {
    const out: DrillStep[] = [];
    for (const [i, s] of steps.entries()) {
      let changes: Partial<DrillStep> = {};
      if (s.changes.trim()) {
        try {
          changes = JSON.parse(s.changes) as Partial<DrillStep>;
        } catch {
          return { error: `Step ${i + 1}: the pose changes are not valid JSON` };
        }
      }
      out.push({
        ...changes,
        ...(s.from ? { from: s.from } : {}),
        caption: s.caption || ' ',
      } as DrillStep);
    }
    return { steps: out };
  }, [steps]);

  if (!poses.data || (!isNew && !drill)) return <Loading error={poses.error ?? loaded.error} />;
  const poseNames = Object.keys(poses.data);
  const update = (i: number, patch: Partial<(typeof steps)[number]>) =>
    setSteps((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  async function submit() {
    if ('error' in parsed) {
      save.setProblems([parsed.error]);
      return;
    }
    const body: DrillInput = {
      ...form,
      steps: parsed.steps.map((s) => ({ ...s, caption: s.caption.trim() })),
    };
    const saved = await save.run(
      () =>
        isNew
          ? api<AdminDrill>('POST', '/admin/drills', body)
          : api<AdminDrill>('PUT', `/admin/drills/${id}`, body),
      'Saved',
    );
    if (saved) {
      setDrill(saved);
      if (isNew) navigate(`/drills/${saved.id}`, { replace: true });
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="crumb" to="/drills">
            ← Drill animations
          </Link>
          <h1>{isNew ? 'New drill' : drill!.title}</h1>
        </div>
        <button className="btn btn-primary" onClick={submit} disabled={save.busy}>
          {save.busy ? 'Saving…' : 'Save'}
        </button>
      </div>
      <Problems items={save.problems} />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="stack">
          <section className="card card-pad">
            <div className="grid-2">
              <Field label="Title">
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </Field>
              <Field label="Slug" hint="The technique's or position's slug.">
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
              </Field>
              <Field label="Kind">
                <select
                  value={form.kind}
                  onChange={(e) => setForm({ ...form, kind: e.target.value as DrillInput['kind'] })}
                >
                  <option value="technique">Technique</option>
                  <option value="position">Position</option>
                  <option value="exercise">Exercise</option>
                </select>
              </Field>
              <Field label="Status" hint="Only published drills reach the app.">
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as DrillInput['status'] })
                  }
                >
                  {ContentStatus.options.map((o) => (
                    <option key={o} value={o}>
                      {words(o)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          {steps.map((s, i) => (
            <section key={i} className="card card-pad">
              <div className="card-head">
                <h3>Step {i + 1}</h3>
                <span className="row">
                  <button
                    className="btn btn-small"
                    disabled={i === 0}
                    onClick={() => setSteps((all) => swap(all, i, i - 1))}
                    aria-label="Move step up"
                  >
                    ↑
                  </button>
                  <button
                    className="btn btn-small"
                    disabled={i === steps.length - 1}
                    onClick={() => setSteps((all) => swap(all, i, i + 1))}
                    aria-label="Move step down"
                  >
                    ↓
                  </button>
                  <button
                    className="btn-link danger"
                    disabled={steps.length === 1}
                    onClick={() => setSteps((all) => all.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </span>
              </div>
              <Field
                label="What to do"
                hint="Shown under the animation. Translate it under Translations once saved."
              >
                <textarea
                  rows={2}
                  value={s.caption}
                  maxLength={300}
                  onChange={(e) => update(i, { caption: e.target.value })}
                />
              </Field>
              <div className="grid-2">
                <Field label="Starts from">
                  <select value={s.from} onChange={(e) => update(i, { from: e.target.value })}>
                    <option value="">No base pose (give both figures in full)</option>
                    {poseNames.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field
                label="Pose changes"
                hint='JSON laid over the base pose: "a" is you, "b" your partner; "arrows": [[x1, y1, x2, y2]]. Limbs take angles or {"to": [x, y], "bend": 1}.'
              >
                <textarea
                  className="code"
                  style={{ minHeight: 80 }}
                  value={s.changes}
                  onChange={(e) => update(i, { changes: e.target.value })}
                />
              </Field>
            </section>
          ))}
          <div>
            <button
              className="btn"
              onClick={() =>
                setSteps((all) => [
                  ...all,
                  { ...(all[all.length - 1] ?? { from: '', changes: '' }), caption: '' },
                ])
              }
              disabled={steps.length >= 12}
            >
              Add a step
            </button>
          </div>

          {drill && (
            <section className="card card-pad">
              <h2>Delete</h2>
              <div>
                <ConfirmButton
                  label="Delete drill"
                  confirm="Click again to delete"
                  onConfirm={async () => {
                    await api('DELETE', `/admin/drills/${drill.id}`);
                    toast('Deleted');
                    navigate('/drills');
                  }}
                />
              </div>
            </section>
          )}
        </div>

        <section className="card card-pad" style={{ position: 'sticky', top: 20 }}>
          <h2>Preview</h2>
          {'error' in parsed ? (
            <div className="errors">{parsed.error}</div>
          ) : (
            <DrillPlayer
              poses={poses.data}
              steps={parsed.steps}
              title={form.title || 'New drill'}
            />
          )}
          <p className="muted small" style={{ margin: 0 }}>
            Drawn with the app's own pose model: this is what phones show. Saving checks the drill
            again.
          </p>
        </section>
      </div>
    </>
  );
}

function swap<T>(list: T[], i: number, j: number): T[] {
  const next = [...list];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

function BasePoses({
  poses,
  onChange,
}: {
  poses: Record<string, DrillPose>;
  onChange: (p: Record<string, DrillPose>) => void;
}) {
  const [name, setName] = useState<string | null>(null);
  const [text, setText] = useState('');
  const save = useSave();
  const editing = name !== null;
  const draft = useMemo((): DrillPose | null => {
    try {
      return JSON.parse(text) as DrillPose;
    } catch {
      return null;
    }
  }, [text]);

  return (
    <section className="card card-pad">
      <div className="card-head">
        <div>
          <h2>Base poses</h2>
          <p className="muted small" style={{ margin: 0 }}>
            Starting positions steps build on. Changing one changes every step that starts from it.
          </p>
        </div>
        <button
          className="btn btn-small"
          onClick={() => {
            setName('newPose');
            setText(JSON.stringify(Object.values(poses)[0] ?? { a: {}, b: {} }, null, 2));
          }}
        >
          New base pose
        </button>
      </div>
      <div className="thumbs">
        {Object.entries(poses).map(([n, p]) => (
          <button
            key={n}
            className={`thumb${n === name ? ' on' : ''}`}
            style={{ width: 150 }}
            onClick={() => {
              setName(n);
              setText(JSON.stringify(p, null, 2));
            }}
          >
            <Thumb poses={{ [n]: p }} steps={[{ from: n, caption: n }]} />
            {n}
          </button>
        ))}
      </div>
      {editing && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="stack">
            <Field
              label="Name"
              hint="Letters and digits, like mountTop. Steps refer to it by this name."
            >
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <textarea
              className="code"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Pose JSON"
            />
            <Problems items={save.problems} />
            <div className="row">
              <button
                className="btn btn-primary"
                disabled={!draft || save.busy}
                onClick={async () => {
                  const saved = await save.run(
                    () =>
                      api<Record<string, DrillPose>>('PUT', '/admin/drills/poses', {
                        name,
                        pose: draft,
                      }),
                    'Base pose saved',
                  );
                  if (saved) onChange(saved);
                }}
              >
                Save base pose
              </button>
              <button className="btn" onClick={() => setName(null)}>
                Close
              </button>
              {name && poses[name] && (
                <ConfirmButton
                  label="Delete"
                  confirm="Sure?"
                  onConfirm={async () => {
                    const saved = await save.run(
                      () => api<Record<string, DrillPose>>('DELETE', `/admin/drills/poses/${name}`),
                      'Deleted',
                    );
                    if (saved) {
                      onChange(saved);
                      setName(null);
                    }
                  }}
                />
              )}
            </div>
          </div>
          <div>
            {draft ? (
              <Thumb poses={{ x: draft }} steps={[{ from: 'x', caption: 'x' }]} />
            ) : (
              <div className="errors">Not valid JSON yet</div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

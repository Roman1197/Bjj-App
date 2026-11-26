import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AccessTier,
  ContentStatus,
  Level,
  Ruleset,
  type AdminLesson,
  type AdminModule,
  type AdminPage,
  type AdminProgram,
  type AdminProgramRow,
  type AdminTechniqueRow,
  type LessonInput,
  type ProgramInput,
} from '@bjj/shared';
import { api, qs } from '../api';
import {
  ConfirmButton,
  Field,
  Loading,
  Pager,
  Pill,
  Problems,
  date,
  toast,
  useLoad,
  useSave,
  words,
} from '../components/ui';
import { slugify } from './Techniques';

export function ProgramsPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q, status]);
  const { data, error } = useLoad(
    () => api<AdminPage<AdminProgramRow>>('GET', `/admin/programs${qs({ q, status, page })}`),
    [q, status, page],
  );
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Programs</h1>
          <p>Structured courses: modules of lessons, each lesson a drill with reps or minutes.</p>
        </div>
        <Link className="btn btn-primary" to="/programs/new">
          New program
        </Link>
      </div>
      <div className="card">
        <div className="card-pad toolbar">
          <input
            type="search"
            placeholder="Search title or slug"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search"
          />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            {ContentStatus.options.map((s) => (
              <option key={s} value={s}>
                {words(s)}
              </option>
            ))}
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : data.items.length === 0 ? (
          <div className="empty">No programs match.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Level</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th className="num">Modules</th>
                  <th className="num">Lessons</th>
                  <th className="num">Enrolled</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr
                    key={p.id}
                    className="clickable"
                    onClick={() => navigate(`/programs/${p.id}`)}
                  >
                    <td>
                      <Link to={`/programs/${p.id}`} onClick={(e) => e.stopPropagation()}>
                        <b>{p.title}</b>
                      </Link>
                      <div className="muted small">{p.slug}</div>
                    </td>
                    <td>{words(p.level)}</td>
                    <td>
                      <Pill value={p.accessTier} label={p.accessTier} />
                    </td>
                    <td>
                      <Pill value={p.status} />
                    </td>
                    <td className="num">{p.moduleCount}</td>
                    <td className="num">{p.lessonCount}</td>
                    <td className="num">{p.enrolled}</td>
                    <td className="muted small">{date(p.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && (
          <Pager page={data.page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
        )}
      </div>
    </>
  );
}

const blank: ProgramInput = {
  slug: '',
  title: '',
  subtitle: '',
  description: '',
  coverUrl: null,
  level: 'FUNDAMENTAL',
  ruleset: 'BOTH',
  accessTier: 'PRO',
  status: 'DRAFT',
  earlyAccessFrom: null,
  earlyAccessTier: 'ELITE',
};

function toInput(p: AdminProgram): ProgramInput {
  return {
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle ?? '',
    description: p.description ?? '',
    coverUrl: p.coverUrl,
    level: p.level,
    ruleset: p.ruleset,
    accessTier: p.accessTier,
    status: p.status,
    earlyAccessFrom: p.earlyAccessFrom,
    earlyAccessTier: p.earlyAccessTier,
  };
}

export function ProgramEditPage() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const [form, setForm] = useState<ProgramInput>(blank);
  const [program, setProgram] = useState<AdminProgram | null>(null);
  const save = useSave();
  const loaded = useLoad(
    async () => (isNew ? null : api<AdminProgram>('GET', `/admin/programs/${id}`)),
    [id],
  );
  useEffect(() => {
    if (loaded.data) {
      setProgram(loaded.data);
      setForm(toInput(loaded.data));
    }
  }, [loaded.data]);
  if (!isNew && !program) return <Loading error={loaded.error} />;

  const set = <K extends keyof ProgramInput>(key: K, value: ProgramInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(status?: ProgramInput['status']) {
    const body = { ...form, status: status ?? form.status, coverUrl: form.coverUrl || null };
    const saved = await save.run(
      () =>
        isNew
          ? api<AdminProgram>('POST', '/admin/programs', body)
          : api<AdminProgram>('PUT', `/admin/programs/${id}`, body),
      status === 'PUBLISHED' ? 'Published' : 'Saved',
    );
    if (saved) {
      setProgram(saved);
      setForm(toInput(saved));
      if (isNew) navigate(`/programs/${saved.id}`, { replace: true });
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="crumb" to="/programs">
            ← Programs
          </Link>
          <h1>{isNew ? 'New program' : program!.title}</h1>
          {program && (
            <p className="row">
              <Pill value={program.status} />
              <span>
                {program.publishedAt ? `Published ${date(program.publishedAt)}` : 'Not published'}
              </span>
            </p>
          )}
        </div>
        <div className="row">
          {program && program.status !== 'PUBLISHED' && (
            <button className="btn" onClick={() => submit('PUBLISHED')} disabled={save.busy}>
              Save and publish
            </button>
          )}
          <button className="btn btn-primary" onClick={() => submit()} disabled={save.busy}>
            {save.busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
      <Problems items={save.problems} />

      <section className="card card-pad">
        <div className="grid-2">
          <Field label="Title">
            <input
              value={form.title}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  title: e.target.value,
                  slug: isNew ? slugify(e.target.value) : f.slug,
                }))
              }
            />
          </Field>
          <Field label="Slug">
            <input value={form.slug} onChange={(e) => set('slug', e.target.value)} />
          </Field>
          <Field label="Subtitle">
            <input value={form.subtitle ?? ''} onChange={(e) => set('subtitle', e.target.value)} />
          </Field>
          <Field label="Cover image URL" hint="Optional.">
            <input value={form.coverUrl ?? ''} onChange={(e) => set('coverUrl', e.target.value)} />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            value={form.description ?? ''}
            onChange={(e) => set('description', e.target.value)}
          />
        </Field>
        <div className="grid-4">
          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) => set('status', e.target.value as ProgramInput['status'])}
            >
              {ContentStatus.options.map((o) => (
                <option key={o} value={o}>
                  {words(o)}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Plan needed"
            hint="One lesson marked as a free sample stays open to everyone."
          >
            <select
              value={form.accessTier}
              onChange={(e) => set('accessTier', e.target.value as ProgramInput['accessTier'])}
            >
              {AccessTier.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Level">
            <select
              value={form.level}
              onChange={(e) => set('level', e.target.value as ProgramInput['level'])}
            >
              {Level.options.map((o) => (
                <option key={o} value={o}>
                  {words(o)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Gi or no-gi">
            <select
              value={form.ruleset}
              onChange={(e) => set('ruleset', e.target.value as ProgramInput['ruleset'])}
            >
              {Ruleset.options.map((o) => (
                <option key={o} value={o}>
                  {o === 'BOTH' ? 'Both' : o === 'GI' ? 'Gi' : 'No-gi'}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      {program ? (
        <Curriculum program={program} onChange={setProgram} />
      ) : (
        <p className="muted">Save the program to add its modules and lessons.</p>
      )}

      {program && (
        <section className="card card-pad">
          <h2>Delete</h2>
          <p className="muted" style={{ margin: 0 }}>
            Only a program nobody has started can be deleted. Archive it otherwise: it leaves the
            app and people keep their progress.
          </p>
          <div>
            <ConfirmButton
              label="Delete program"
              confirm="Click again to delete"
              onConfirm={async () => {
                const ok = await save.run(() =>
                  api('DELETE', `/admin/programs/${program.id}`).then(() => true),
                );
                if (ok) {
                  toast('Deleted');
                  navigate('/programs');
                }
              }}
            />
          </div>
        </section>
      )}
    </>
  );
}

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

function Curriculum({
  program,
  onChange,
}: {
  program: AdminProgram;
  onChange: (p: AdminProgram) => void;
}) {
  const save = useSave();
  const [title, setTitle] = useState('');
  const base = `/admin/programs/${program.id}`;
  const act = async (fn: () => Promise<AdminProgram>, done?: string) => {
    const p = await save.run(fn, done);
    if (p) onChange(p);
    return p;
  };
  return (
    <section className="card card-pad">
      <div className="card-head">
        <h2>Modules and lessons</h2>
        <span className="muted small">
          {program.modules.length} modules ·{' '}
          {program.modules.reduce((n, m) => n + m.lessons.length, 0)} lessons
        </span>
      </div>
      <Problems items={save.problems} />
      {program.modules.map((m, i) => (
        <ModuleCard
          key={m.id}
          module={m}
          index={i}
          count={program.modules.length}
          base={base}
          act={act}
          onMove={(to) =>
            act(() =>
              api('PUT', `${base}/modules/order`, {
                ids: move(program.modules, i, to).map((x) => x.id),
              }),
            )
          }
        />
      ))}
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await act(() => api('POST', `${base}/modules`, { title }), 'Module added'))
            setTitle('');
        }}
      >
        <input
          className="grow"
          placeholder="New module, like “Week one: escapes”"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button className="btn" disabled={!title.trim() || save.busy}>
          Add module
        </button>
      </form>
    </section>
  );
}

function ModuleCard({
  module: m,
  index,
  count,
  base,
  act,
  onMove,
}: {
  module: AdminModule;
  index: number;
  count: number;
  base: string;
  act: (fn: () => Promise<AdminProgram>, done?: string) => Promise<AdminProgram | null>;
  onMove: (to: number) => void;
}) {
  const [title, setTitle] = useState(m.title);
  const [summary, setSummary] = useState(m.summary ?? '');
  useEffect(() => {
    setTitle(m.title);
    setSummary(m.summary ?? '');
  }, [m.title, m.summary]);
  const changed = title !== m.title || summary !== (m.summary ?? '');
  return (
    <div className="module">
      <div className="row">
        <b className="muted">{index + 1}</b>
        <input
          className="grow"
          aria-label="Module title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ fontWeight: 600 }}
        />
        <button
          className="btn btn-small"
          disabled={index === 0}
          onClick={() => onMove(index - 1)}
          aria-label="Move up"
        >
          ↑
        </button>
        <button
          className="btn btn-small"
          disabled={index === count - 1}
          onClick={() => onMove(index + 1)}
          aria-label="Move down"
        >
          ↓
        </button>
        <ConfirmButton
          small
          label="Remove"
          confirm={m.lessons.length ? `Remove with ${m.lessons.length} lessons?` : 'Sure?'}
          onConfirm={() => act(() => api('DELETE', `${base}/modules/${m.id}`), 'Module removed')}
        />
      </div>
      <div className="row">
        <input
          className="grow"
          aria-label="Module summary"
          placeholder="Summary (optional)"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        {changed && (
          <button
            className="btn btn-small btn-primary"
            onClick={() =>
              act(() => api('PUT', `${base}/modules/${m.id}`, { title, summary }), 'Saved')
            }
          >
            Save module
          </button>
        )}
      </div>
      {m.lessons.map((l, i) => (
        <LessonRow
          key={l.id}
          lesson={l}
          first={i === 0}
          last={i === m.lessons.length - 1}
          onSave={(input) => act(() => api('PUT', `${base}/lessons/${l.id}`, input), 'Saved')}
          onRemove={() => act(() => api('DELETE', `${base}/lessons/${l.id}`), 'Lesson removed')}
          onMove={(delta) =>
            act(() =>
              api('PUT', `${base}/modules/${m.id}/lessons/order`, {
                ids: move(m.lessons, i, i + delta).map((x) => x.id),
              }),
            )
          }
        />
      ))}
      <LessonRow
        onSave={(input) =>
          act(() => api('POST', `${base}/modules/${m.id}/lessons`, input), 'Lesson added')
        }
      />
    </div>
  );
}

const emptyLesson: LessonInput = {
  title: '',
  notes: '',
  drillReps: null,
  drillMinutes: null,
  isPreview: false,
  techniqueId: null,
};

function LessonRow({
  lesson,
  first,
  last,
  onSave,
  onRemove,
  onMove,
}: {
  lesson?: AdminLesson;
  first?: boolean;
  last?: boolean;
  onSave: (input: LessonInput) => Promise<unknown>;
  onRemove?: () => void;
  onMove?: (delta: number) => void;
}) {
  const initial: LessonInput = lesson
    ? {
        title: lesson.title,
        notes: lesson.notes ?? '',
        drillReps: lesson.drillReps,
        drillMinutes: lesson.drillMinutes,
        isPreview: lesson.isPreview,
        techniqueId: lesson.techniqueId,
      }
    : emptyLesson;
  const [form, setForm] = useState<LessonInput>(initial);
  const [technique, setTechnique] = useState(lesson?.technique ?? null);
  const [q, setQ] = useState('');
  useEffect(() => {
    setForm(initial);
    setTechnique(lesson?.technique ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson]);
  const found = useLoad(
    async () =>
      q.length >= 2
        ? api<AdminPage<AdminTechniqueRow>>('GET', `/admin/techniques${qs({ q, pageSize: 6 })}`)
        : null,
    [q],
  );
  const changed = JSON.stringify(form) !== JSON.stringify(initial);
  const num = (v: string) => (v ? Number(v) : null);

  return (
    <div
      className="stack"
      style={{ gap: 6, borderTop: '1px dashed var(--border)', paddingTop: 10 }}
    >
      <div className="lesson">
        <input
          aria-label="Lesson title"
          placeholder={lesson ? '' : 'New lesson'}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <input
          aria-label="Lesson notes"
          placeholder="Coaching notes"
          value={form.notes ?? ''}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        <input
          aria-label="Reps"
          type="number"
          min={1}
          placeholder="Reps"
          value={form.drillReps ?? ''}
          onChange={(e) => setForm({ ...form, drillReps: num(e.target.value), drillMinutes: null })}
        />
        <input
          aria-label="Minutes"
          type="number"
          min={1}
          placeholder="Minutes"
          value={form.drillMinutes ?? ''}
          onChange={(e) => setForm({ ...form, drillMinutes: num(e.target.value), drillReps: null })}
        />
        <span className="row" style={{ flexWrap: 'nowrap' }}>
          {lesson && (
            <>
              <button
                className="btn btn-small"
                disabled={first}
                onClick={() => onMove?.(-1)}
                aria-label="Move lesson up"
              >
                ↑
              </button>
              <button
                className="btn btn-small"
                disabled={last}
                onClick={() => onMove?.(1)}
                aria-label="Move lesson down"
              >
                ↓
              </button>
            </>
          )}
          {(changed || !lesson) && (
            <button
              className="btn btn-small btn-primary"
              disabled={!form.title.trim()}
              onClick={async () => {
                const ok = await onSave(form);
                if (ok && !lesson) {
                  setForm(emptyLesson);
                  setTechnique(null);
                }
              }}
            >
              {lesson ? 'Save' : 'Add'}
            </button>
          )}
          {lesson && (
            <button className="btn-link danger" onClick={onRemove}>
              Remove
            </button>
          )}
        </span>
      </div>
      <div className="row small">
        <label className="check">
          <input
            type="checkbox"
            checked={form.isPreview}
            onChange={(e) => setForm({ ...form, isPreview: e.target.checked })}
          />
          Free sample
        </label>
        <span className="muted">Technique:</span>
        {technique ? (
          <>
            <b>{technique.name}</b>
            <button
              className="btn-link"
              onClick={() => {
                setTechnique(null);
                setForm({ ...form, techniqueId: null });
              }}
            >
              change
            </button>
          </>
        ) : (
          <input
            style={{ maxWidth: 260 }}
            placeholder="Find a technique"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Find a technique"
          />
        )}
        {!technique &&
          found.data?.items.map((t) => (
            <button
              key={t.id}
              className="btn btn-small"
              onClick={() => {
                setTechnique({ id: t.id, slug: t.slug, name: t.name });
                setForm({ ...form, techniqueId: t.id });
                setQ('');
              }}
            >
              {t.name}
            </button>
          ))}
      </div>
    </div>
  );
}

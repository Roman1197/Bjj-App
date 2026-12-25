import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AccessTier,
  ContentStatus,
  Level,
  RelationKind,
  Ruleset,
  TechniqueType,
  type AdminPage,
  type AdminPosition,
  type AdminTag,
  type AdminTechnique,
  type AdminTechniqueInput,
  type AdminTechniqueRow,
} from '@bjj/shared';
import { api, qs } from '../api';
import {
  ConfirmButton,
  Field,
  LinesField,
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

export function TechniquesPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q, status, type]);
  const { data, error } = useLoad(
    () =>
      api<AdminPage<AdminTechniqueRow>>('GET', `/admin/techniques${qs({ q, status, type, page })}`),
    [q, status, type, page],
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Techniques</h1>
          <p>The library. Drafts stay out of the app until published.</p>
        </div>
        <Link className="btn btn-primary" to="/techniques/new">
          New technique
        </Link>
      </div>
      <div className="card">
        <div className="card-pad toolbar">
          <input
            type="search"
            placeholder="Search name, slug or alias"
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
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">
            <option value="">Any type</option>
            {TechniqueType.options.map((s) => (
              <option key={s} value={s}>
                {words(s)}
              </option>
            ))}
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : data.items.length === 0 ? (
          <div className="empty">No techniques match.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Position</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Drill</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((t) => (
                  <tr
                    key={t.id}
                    className="clickable"
                    onClick={() => navigate(`/techniques/${t.id}`)}
                  >
                    <td>
                      <Link to={`/techniques/${t.id}`} onClick={(e) => e.stopPropagation()}>
                        <b>{t.name}</b>
                      </Link>
                      <div className="muted small">{t.slug}</div>
                    </td>
                    <td>{words(t.type)}</td>
                    <td>{t.position?.name ?? '—'}</td>
                    <td>
                      <Pill value={t.accessTier} label={t.accessTier} />
                    </td>
                    <td>
                      <Pill value={t.status} />
                    </td>
                    <td>{t.hasDrill ? 'Yes' : <span className="muted">—</span>}</td>
                    <td className="muted small">{date(t.updatedAt)}</td>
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

const blank: AdminTechniqueInput = {
  name: '',
  slug: '',
  type: 'SUBMISSION',
  level: 'FUNDAMENTAL',
  ruleset: 'BOTH',
  positionId: null,
  videoId: null,
  summary: '',
  body: '',
  aliases: [],
  keyDetails: [],
  commonMistakes: [],
  tagIds: [],
  accessTier: 'FREE',
  publishedAt: null,
  earlyAccessFrom: null,
  earlyAccessTier: 'ELITE',
  status: 'DRAFT',
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

function toInput(t: AdminTechnique): AdminTechniqueInput {
  return {
    name: t.name,
    slug: t.slug,
    type: t.type,
    level: t.level,
    ruleset: t.ruleset,
    positionId: t.position?.id ?? null,
    videoId: t.videoId,
    summary: t.summary ?? '',
    body: t.body ?? '',
    aliases: t.aliases,
    keyDetails: t.keyDetails,
    commonMistakes: t.commonMistakes,
    tagIds: t.tagIds,
    accessTier: t.accessTier,
    publishedAt: t.publishedAt,
    earlyAccessFrom: t.earlyAccessFrom,
    earlyAccessTier: t.earlyAccessTier,
    status: t.status,
  };
}

/** datetime-local works in the browser's zone; the API takes ISO instants. */
function toLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
function fromLocal(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export function TechniqueEditPage() {
  const { id } = useParams();
  const isNew = id === 'new';
  const navigate = useNavigate();
  const [form, setForm] = useState<AdminTechniqueInput>(blank);
  const [current, setCurrent] = useState<AdminTechnique | null>(null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const save = useSave();
  const positions = useLoad(() => api<AdminPosition[]>('GET', '/admin/positions'), []);
  const tags = useLoad(() => api<AdminTag[]>('GET', '/admin/tags'), []);
  const loaded = useLoad(
    async () => (isNew ? null : api<AdminTechnique>('GET', `/admin/techniques/${id}`)),
    [id],
  );

  useEffect(() => {
    if (loaded.data) {
      setCurrent(loaded.data);
      setForm(toInput(loaded.data));
    }
  }, [loaded.data]);

  if (!isNew && !current) return <Loading error={loaded.error} />;

  const set = <K extends keyof AdminTechniqueInput>(key: K, value: AdminTechniqueInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(status?: AdminTechniqueInput['status']) {
    const body = { ...form, status: status ?? form.status };
    const saved = await save.run(
      () =>
        isNew
          ? api<AdminTechnique>('POST', '/admin/techniques', body)
          : api<AdminTechnique>('PUT', `/admin/techniques/${id}`, body),
      status === 'PUBLISHED' ? 'Published' : 'Saved',
    );
    if (saved) {
      setCurrent(saved);
      setForm(toInput(saved));
      if (isNew) navigate(`/techniques/${saved.id}`, { replace: true });
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="crumb" to="/techniques">
            ← Techniques
          </Link>
          <h1>{isNew ? 'New technique' : current!.name}</h1>
          {current && (
            <p className="row">
              <Pill value={current.status} />
              <span>
                {current.publishedAt ? `Published ${date(current.publishedAt)}` : 'Not published'} ·
                updated {date(current.updatedAt)}
              </span>
              {current.hasDrill && <Link to="/drills">Has a drill animation</Link>}
            </p>
          )}
        </div>
        <div className="row">
          {current && current.status !== 'PUBLISHED' && (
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

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="card card-pad">
          <h2>What it is</h2>
          <Field label="Name">
            <input
              value={form.name}
              onChange={(e) => {
                set('name', e.target.value);
                if (!slugTouched) set('slug', slugify(e.target.value));
              }}
            />
          </Field>
          <Field
            label="Slug"
            hint="Its address in the app and the API. Changing it breaks links people have saved."
          >
            <input
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', e.target.value);
              }}
            />
          </Field>
          <div className="grid-2">
            <Field label="Type">
              <select
                value={form.type}
                onChange={(e) => set('type', e.target.value as AdminTechniqueInput['type'])}
              >
                {TechniqueType.options.map((o) => (
                  <option key={o} value={o}>
                    {words(o)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Position">
              <select
                value={form.positionId ?? ''}
                onChange={(e) => set('positionId', e.target.value || null)}
              >
                <option value="">None</option>
                {positions.data?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Level">
              <select
                value={form.level}
                onChange={(e) => set('level', e.target.value as AdminTechniqueInput['level'])}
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
                onChange={(e) => set('ruleset', e.target.value as AdminTechniqueInput['ruleset'])}
              >
                {Ruleset.options.map((o) => (
                  <option key={o} value={o}>
                    {o === 'BOTH' ? 'Both' : o === 'GI' ? 'Gi' : 'No-gi'}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Summary" hint="One or two sentences, shown under the title.">
            <textarea
              value={form.summary ?? ''}
              maxLength={500}
              onChange={(e) => set('summary', e.target.value)}
            />
          </Field>
          <LinesField
            label="Key details"
            value={form.keyDetails}
            onChange={(v) => set('keyDetails', v)}
          />
          <LinesField
            label="Common mistakes"
            value={form.commonMistakes}
            onChange={(v) => set('commonMistakes', v)}
          />
          <LinesField
            label="Other names"
            hint="One per line, for search: juji gatame, cross armbar."
            value={form.aliases}
            onChange={(v) => set('aliases', v)}
          />
          <Field label="Full breakdown" hint="Optional long notes, in Markdown.">
            <textarea
              value={form.body ?? ''}
              rows={6}
              onChange={(e) => set('body', e.target.value)}
            />
          </Field>
        </section>

        <div className="stack">
          <section className="card card-pad">
            <h2>Who sees it, and when</h2>
            <div className="grid-2">
              <Field label="Status">
                <select
                  value={form.status}
                  onChange={(e) => set('status', e.target.value as AdminTechniqueInput['status'])}
                >
                  {ContentStatus.options.map((o) => (
                    <option key={o} value={o}>
                      {words(o)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Plan needed">
                <select
                  value={form.accessTier}
                  onChange={(e) =>
                    set('accessTier', e.target.value as AdminTechniqueInput['accessTier'])
                  }
                >
                  {AccessTier.options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field
              label="Release on"
              hint="Leave empty to publish as soon as the status is Published. A future date schedules it."
            >
              <input
                type="datetime-local"
                value={toLocal(form.publishedAt)}
                onChange={(e) => set('publishedAt', fromLocal(e.target.value))}
              />
            </Field>
            <Field
              label="Early access from"
              hint="Optional. From this date everyone sees it, locked, and the early-access plan can open it before the release."
            >
              <input
                type="datetime-local"
                value={toLocal(form.earlyAccessFrom)}
                onChange={(e) => set('earlyAccessFrom', fromLocal(e.target.value))}
              />
            </Field>
          </section>

          <section className="card card-pad">
            <h2>Tags</h2>
            <div className="row">
              {tags.data?.length === 0 && (
                <span className="muted">No tags yet. Add them under Positions and tags.</span>
              )}
              {tags.data?.map((t) => (
                <label key={t.id} className="check">
                  <input
                    type="checkbox"
                    checked={form.tagIds.includes(t.id)}
                    onChange={(e) =>
                      set(
                        'tagIds',
                        e.target.checked
                          ? [...form.tagIds, t.id]
                          : form.tagIds.filter((x) => x !== t.id),
                      )
                    }
                  />
                  {t.name}
                </label>
              ))}
            </div>
          </section>

          {current && <Relations technique={current} onChange={setCurrent} />}

          {current && (
            <section className="card card-pad">
              <h2>Delete</h2>
              <p className="muted" style={{ margin: 0 }}>
                It leaves the app. Lessons and assignments that use it keep working until they are
                edited.
              </p>
              <div>
                <ConfirmButton
                  label="Delete technique"
                  confirm="Click again to delete"
                  onConfirm={async () => {
                    await api('DELETE', `/admin/techniques/${current.id}`);
                    toast('Deleted');
                    navigate('/techniques');
                  }}
                />
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function Relations({
  technique,
  onChange,
}: {
  technique: AdminTechnique;
  onChange: (t: AdminTechnique) => void;
}) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<RelationKind>('SETUP_FOR');
  const save = useSave();
  const found = useLoad(
    async () =>
      q.length >= 2
        ? api<AdminPage<AdminTechniqueRow>>('GET', `/admin/techniques${qs({ q, pageSize: 8 })}`)
        : null,
    [q],
  );
  return (
    <section className="card card-pad">
      <h2>Goes with</h2>
      <p className="muted small" style={{ margin: 0 }}>
        Links shown on the technique: what it sets up, what counters it, what comes next.
      </p>
      {technique.relations.length === 0 && <span className="muted">No links yet.</span>}
      {technique.relations.map((r) => (
        <div key={r.id} className="row">
          <span className="grow">
            <b>{words(r.kind)}</b> {r.to.name}
          </span>
          <button
            className="btn-link danger"
            onClick={() =>
              save.run(() =>
                api<AdminTechnique>(
                  'DELETE',
                  `/admin/techniques/${technique.id}/relations/${r.id}`,
                ).then(onChange),
              )
            }
          >
            Remove
          </button>
        </div>
      ))}
      <div className="row">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as RelationKind)}
          style={{ width: 'auto' }}
          aria-label="Kind of link"
        >
          {RelationKind.options.map((k) => (
            <option key={k} value={k}>
              {words(k)}
            </option>
          ))}
        </select>
        <input
          className="grow"
          placeholder="Find a technique to link"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {found.data?.items
        .filter((t) => t.id !== technique.id)
        .map((t) => (
          <div key={t.id} className="row">
            <span className="grow">{t.name}</span>
            <button
              className="btn btn-small"
              onClick={async () => {
                const saved = await save.run(() =>
                  api<AdminTechnique>('POST', `/admin/techniques/${technique.id}/relations`, {
                    toId: t.id,
                    kind,
                  }),
                );
                if (saved) {
                  onChange(saved);
                  setQ('');
                }
              }}
            >
              Link
            </button>
          </div>
        ))}
      <Problems items={save.problems} />
    </section>
  );
}

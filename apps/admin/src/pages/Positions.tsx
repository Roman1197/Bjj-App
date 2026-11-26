import { useState } from 'react';
import type { AdminPosition, AdminTag, PositionInput, TagInput } from '@bjj/shared';
import { api } from '../api';
import { ConfirmButton, Loading, Problems, toast, useLoad, useSave } from '../components/ui';
import { slugify } from './Techniques';

const FAMILIES: Array<PositionInput['family']> = ['guard', 'top', 'back', 'standing'];
const TAG_KINDS: Array<TagInput['kind']> = [
  'general',
  'competition',
  'style',
  'bodytype',
  'belt',
  'source',
];

export function PositionsPage() {
  const positions = useLoad(() => api<AdminPosition[]>('GET', '/admin/positions'), []);
  const tags = useLoad(() => api<AdminTag[]>('GET', '/admin/tags'), []);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Positions and tags</h1>
          <p>Positions group techniques in the library. Tags help people search.</p>
        </div>
      </div>
      <section className="card">
        <div className="card-pad card-head">
          <h2>Positions</h2>
        </div>
        {!positions.data ? (
          <Loading error={positions.error} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Family</th>
                  <th className="num">Order</th>
                  <th className="num">Techniques</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {positions.data.map((p) => (
                  <PositionRow key={p.id} position={p} onSaved={positions.reload} />
                ))}
                <PositionRow onSaved={positions.reload} />
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card">
        <div className="card-pad card-head">
          <h2>Tags</h2>
        </div>
        {!tags.data ? (
          <Loading error={tags.error} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Kind</th>
                  <th className="num">Techniques</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tags.data.map((t) => (
                  <TagRow key={t.id} tag={t} onSaved={tags.reload} />
                ))}
                <TagRow onSaved={tags.reload} />
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

function PositionRow({ position, onSaved }: { position?: AdminPosition; onSaved: () => void }) {
  const [form, setForm] = useState<PositionInput>(
    position ?? { name: '', slug: '', family: 'guard', sortOrder: 0, description: null },
  );
  const save = useSave();
  const changed = position
    ? form.name !== position.name ||
      form.slug !== position.slug ||
      form.family !== position.family ||
      form.sortOrder !== position.sortOrder
    : form.name.trim().length > 1;
  return (
    <>
      <tr>
        <td>
          <input
            aria-label="Position name"
            placeholder={position ? '' : 'New position'}
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
                slug: position ? form.slug : slugify(e.target.value),
              })
            }
          />
        </td>
        <td>
          <input
            aria-label="Slug"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
          />
        </td>
        <td>
          <select
            aria-label="Family"
            value={form.family}
            onChange={(e) =>
              setForm({ ...form, family: e.target.value as PositionInput['family'] })
            }
          >
            {FAMILIES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </td>
        <td className="num" style={{ width: 90 }}>
          <input
            aria-label="Order"
            type="number"
            min={0}
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
          />
        </td>
        <td className="num">{position?.techniqueCount ?? ''}</td>
        <td className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
          <button
            className={`btn btn-small${position ? '' : ' btn-primary'}`}
            disabled={!changed || save.busy}
            onClick={async () => {
              const ok = await save.run(
                () =>
                  position
                    ? api('PUT', `/admin/positions/${position.id}`, form)
                    : api('POST', '/admin/positions', form),
                position ? 'Saved' : 'Added',
              );
              if (ok) {
                if (!position)
                  setForm({ name: '', slug: '', family: 'guard', sortOrder: 0, description: null });
                onSaved();
              }
            }}
          >
            {position ? 'Save' : 'Add'}
          </button>
          {position && (
            <ConfirmButton
              small
              label="Delete"
              confirm={position.techniqueCount ? `Unlink ${position.techniqueCount}?` : 'Sure?'}
              onConfirm={async () => {
                await save.run(() => api('DELETE', `/admin/positions/${position.id}`), 'Deleted');
                onSaved();
              }}
            />
          )}
        </td>
      </tr>
      {save.problems.length > 0 && (
        <tr>
          <td colSpan={6}>
            <Problems items={save.problems} />
          </td>
        </tr>
      )}
    </>
  );
}

function TagRow({ tag, onSaved }: { tag?: AdminTag; onSaved: () => void }) {
  const [form, setForm] = useState<TagInput>(tag ?? { name: '', slug: '', kind: 'general' });
  const save = useSave();
  const changed = tag
    ? form.name !== tag.name || form.slug !== tag.slug || form.kind !== tag.kind
    : form.name.trim().length > 0;
  return (
    <>
      <tr>
        <td>
          <input
            aria-label="Tag name"
            placeholder={tag ? '' : 'New tag'}
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
                slug: tag ? form.slug : slugify(e.target.value),
              })
            }
          />
        </td>
        <td>
          <input
            aria-label="Slug"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
          />
        </td>
        <td>
          <select
            aria-label="Kind"
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value as TagInput['kind'] })}
          >
            {TAG_KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </td>
        <td className="num">{tag?.techniqueCount ?? ''}</td>
        <td className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
          <button
            className={`btn btn-small${tag ? '' : ' btn-primary'}`}
            disabled={!changed || save.busy}
            onClick={async () => {
              const ok = await save.run(
                () =>
                  tag
                    ? api('PUT', `/admin/tags/${tag.id}`, form)
                    : api('POST', '/admin/tags', form),
                tag ? 'Saved' : 'Added',
              );
              if (ok) {
                if (!tag) setForm({ name: '', slug: '', kind: 'general' });
                onSaved();
              }
            }}
          >
            {tag ? 'Save' : 'Add'}
          </button>
          {tag && (
            <ConfirmButton
              small
              label="Delete"
              confirm="Sure?"
              onConfirm={async () => {
                await api('DELETE', `/admin/tags/${tag.id}`);
                toast('Deleted');
                onSaved();
              }}
            />
          )}
        </td>
      </tr>
      {save.problems.length > 0 && (
        <tr>
          <td colSpan={5}>
            <Problems items={save.problems} />
          </td>
        </tr>
      )}
    </>
  );
}

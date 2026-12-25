import type { AdminAcademyRow } from '@bjj/shared';
import { api } from '../api';
import { Loading, day, useLoad } from '../components/ui';

export function AcademiesPage() {
  const { data, error } = useLoad(() => api<AdminAcademyRow[]>('GET', '/admin/academies'), []);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Academies</h1>
          <p>
            Every gym on the platform. In the app, the Coach tab opens any of them for an admin.
          </p>
        </div>
      </div>
      <div className="card">
        {!data ? (
          <Loading error={error} />
        ) : data.length === 0 ? (
          <div className="empty">No academies yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>City</th>
                  <th>Time zone</th>
                  <th className="num">Members</th>
                  <th className="num">Coaches</th>
                  <th className="num">Classes held</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {data.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <b>{a.name}</b>
                      <div className="muted small">{a.slug}</div>
                    </td>
                    <td>{a.city ?? '—'}</td>
                    <td className="small">
                      {a.timezone ?? <span className="muted">Not set</span>}
                    </td>
                    <td className="num">{a.members}</td>
                    <td className="num">{a.coaches}</td>
                    <td className="num">{a.classesHeld}</td>
                    <td className="muted small">{day(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

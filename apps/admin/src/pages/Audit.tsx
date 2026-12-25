import { useEffect, useState } from 'react';
import type { AdminAuditEntry, AdminPage } from '@bjj/shared';
import { api, qs } from '../api';
import { Loading, Pager, date, useLoad } from '../components/ui';

const AREAS = [
  'technique',
  'program',
  'drill',
  'translation',
  'position',
  'tag',
  'user',
  'entitlement',
  'admin',
  'auth',
];

export function AuditPage() {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [action]);
  const { data, error } = useLoad(
    () => api<AdminPage<AdminAuditEntry>>('GET', `/admin/audit${qs({ action, page })}`),
    [action, page],
  );
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Audit log</h1>
          <p>Who changed what, newest first. Every change made here is recorded.</p>
        </div>
      </div>
      <div className="card">
        <div className="card-pad toolbar">
          <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Area">
            <option value="">Everything</option>
            {AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : data.items.length === 0 ? (
          <div className="empty">Nothing recorded yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who</th>
                  <th>What</th>
                  <th>Record</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((e) => (
                  <tr key={e.id}>
                    <td className="small" style={{ whiteSpace: 'nowrap' }}>
                      {date(e.createdAt)}
                    </td>
                    <td className="small">
                      {e.actor?.email ?? <span className="muted">system</span>}
                    </td>
                    <td>
                      <code>{e.action}</code>
                    </td>
                    <td className="small muted">{e.subject}</td>
                    <td className="small muted" style={{ maxWidth: 360, overflowWrap: 'anywhere' }}>
                      {e.metadata ? JSON.stringify(e.metadata) : ''}
                    </td>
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

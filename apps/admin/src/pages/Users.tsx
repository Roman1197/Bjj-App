import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PlatformRole, type AdminPage, type AdminUserDetail, type AdminUserRow } from '@bjj/shared';
import { api, qs } from '../api';
import {
  ConfirmButton,
  Field,
  Loading,
  Pager,
  Pill,
  Problems,
  date,
  day,
  useLoad,
  useSave,
  words,
} from '../components/ui';

export function UsersPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q, role]);
  const { data, error } = useLoad(
    () => api<AdminPage<AdminUserRow>>('GET', `/admin/users${qs({ q, role, page })}`),
    [q, role, page],
  );
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Users</h1>
          <p>Everyone with an account. Open one to change their plan, role or access.</p>
        </div>
      </div>
      <div className="card">
        <div className="card-pad toolbar">
          <input
            type="search"
            placeholder="Search email or name"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search"
          />
          <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
            <option value="">Any role</option>
            {PlatformRole.options.map((r) => (
              <option key={r} value={r}>
                {words(r)}
              </option>
            ))}
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : data.items.length === 0 ? (
          <div className="empty">No users match.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Plan</th>
                  <th>Belt</th>
                  <th>Joined</th>
                  <th>Last sign-in</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id} className="clickable" onClick={() => navigate(`/users/${u.id}`)}>
                    <td>
                      <Link to={`/users/${u.id}`} onClick={(e) => e.stopPropagation()}>
                        <b>{u.displayName}</b>
                      </Link>
                      <div className="muted small">{u.email}</div>
                    </td>
                    <td>
                      {u.role === 'USER' ? 'User' : <Pill value={u.role} label={u.role} />}{' '}
                      {!u.isActive && <Pill value="bad" label="Suspended" />}
                    </td>
                    <td>
                      <Pill value={u.tier} label={u.tier} />
                    </td>
                    <td>{words(u.belt)}</td>
                    <td className="muted small">{day(u.createdAt)}</td>
                    <td className="muted small">{date(u.lastLoginAt)}</td>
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

export function UserPage({ meId }: { meId: string }) {
  const { id } = useParams();
  const {
    data: user,
    setData,
    error,
  } = useLoad(() => api<AdminUserDetail>('GET', `/admin/users/${id}`), [id]);
  const [tier, setTier] = useState<'PRO' | 'ELITE'>('PRO');
  const [until, setUntil] = useState('');
  const save = useSave();
  if (!user) return <Loading error={error} />;
  const isMe = user.id === meId;
  const act = async (fn: () => Promise<AdminUserDetail>, done: string) => {
    const u = await save.run(fn, done);
    if (u) setData(u);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="crumb" to="/users">
            ← Users
          </Link>
          <h1>{user.displayName}</h1>
          <p className="row">
            <span>{user.email}</span>
            {user.role !== 'USER' && <Pill value={user.role} label={user.role} />}
            {!user.isActive && <Pill value="bad" label="Suspended" />}
            {isMe && <span className="muted">(you)</span>}
          </p>
        </div>
      </div>
      <Problems items={save.problems} />

      <div className="grid-4">
        <div className="card stat">
          <b>
            <Pill value={user.tier} label={user.tier} />
          </b>
          <span>Plan now</span>
        </div>
        <div className="card stat">
          <b>{user.sessionsLogged}</b>
          <span>Sessions logged</span>
        </div>
        <div className="card stat">
          <b style={{ fontSize: 18 }}>{day(user.lastSessionAt)}</b>
          <span>Last session</span>
        </div>
        <div className="card stat">
          <b style={{ fontSize: 18 }}>{words(user.belt)}</b>
          <span>
            Belt, {user.stripes} {user.stripes === 1 ? 'stripe' : 'stripes'}
          </span>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="card card-pad">
          <h2>Plan</h2>
          <p className="muted" style={{ margin: 0 }}>
            Give a plan by hand: to a coach, a tester, or someone support is helping. Admins and
            creators always have everything.
          </p>
          <div className="row" style={{ alignItems: 'end' }}>
            <Field label="Plan">
              <select value={tier} onChange={(e) => setTier(e.target.value as 'PRO' | 'ELITE')}>
                <option>PRO</option>
                <option>ELITE</option>
              </select>
            </Field>
            <Field label="Until" hint="Empty: no end date.">
              <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
            </Field>
            <button
              className="btn btn-primary"
              disabled={save.busy}
              onClick={() =>
                act(
                  () =>
                    api('POST', `/admin/users/${user.id}/entitlements`, {
                      tier,
                      expiresAt: until ? new Date(`${until}T23:59:59`).toISOString() : null,
                    }),
                  `Gave ${tier}`,
                )
              }
            >
              Give plan
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>From</th>
                  <th>Until</th>
                  <th>Source</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {user.entitlements.length === 0 && (
                  <tr>
                    <td colSpan={5} className="muted">
                      No plans yet: FREE.
                    </td>
                  </tr>
                )}
                {user.entitlements.map((e) => {
                  const active =
                    !e.revokedAt && (!e.expiresAt || new Date(e.expiresAt) > new Date());
                  return (
                    <tr key={e.id}>
                      <td>
                        <Pill value={e.tier} label={e.tier} />
                        {e.programId && <span className="muted small"> one program</span>}
                      </td>
                      <td className="small">{day(e.startsAt)}</td>
                      <td className="small">
                        {e.revokedAt
                          ? `Revoked ${day(e.revokedAt)}`
                          : e.expiresAt
                            ? day(e.expiresAt)
                            : 'No end'}
                      </td>
                      <td className="small">{words(e.source)}</td>
                      <td>
                        {active && (
                          <ConfirmButton
                            small
                            label="Revoke"
                            confirm="Sure?"
                            onConfirm={() =>
                              act(
                                () => api('DELETE', `/admin/users/${user.id}/entitlements/${e.id}`),
                                'Revoked',
                              )
                            }
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="stack">
          <section className="card card-pad">
            <h2>Role</h2>
            <p className="muted" style={{ margin: 0 }}>
              Creators can publish content; admins can do everything here. Changing it signs them
              out, so their next session carries the new role.
            </p>
            <div className="row">
              {PlatformRole.options.map((r) => (
                <button
                  key={r}
                  className={`btn${user.role === r ? ' btn-primary' : ''}`}
                  disabled={user.role === r || save.busy || (isMe && r !== 'ADMIN')}
                  onClick={() =>
                    act(
                      () => api('PUT', `/admin/users/${user.id}/role`, { role: r }),
                      `Now ${words(r).toLowerCase()}`,
                    )
                  }
                >
                  {words(r)}
                </button>
              ))}
            </div>
          </section>

          <section className="card card-pad">
            <h2>Academies</h2>
            {user.academies.length === 0 ? (
              <span className="muted">Not in an academy.</span>
            ) : (
              user.academies.map((a) => (
                <div key={a.id}>
                  <b>{a.name}</b> <span className="muted">· {words(a.role)}</span>
                </div>
              ))
            )}
          </section>

          <section className="card card-pad">
            <h2>Access</h2>
            {user.isActive ? (
              <>
                <p className="muted" style={{ margin: 0 }}>
                  Suspending signs them out everywhere and stops them signing in. Nothing is
                  deleted.
                </p>
                <div>
                  {isMe ? (
                    <span className="muted">You cannot suspend yourself.</span>
                  ) : (
                    <ConfirmButton
                      label="Suspend"
                      confirm="Click again to suspend"
                      onConfirm={() =>
                        act(
                          () => api('PUT', `/admin/users/${user.id}/active`, { isActive: false }),
                          'Suspended',
                        )
                      }
                    />
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="muted" style={{ margin: 0 }}>
                  Suspended: they cannot sign in.
                </p>
                <div>
                  <button
                    className="btn btn-primary"
                    onClick={() =>
                      act(
                        () => api('PUT', `/admin/users/${user.id}/active`, { isActive: true }),
                        'Reactivated',
                      )
                    }
                  >
                    Reactivate
                  </button>
                </div>
              </>
            )}
            <p className="muted small" style={{ margin: 0 }}>
              Joined {date(user.createdAt)} · last sign-in {date(user.lastLoginAt)}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

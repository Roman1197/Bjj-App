import { useEffect, useState, type FormEvent } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { MeResponse } from '@bjj/shared';
import { api, hasSession, setSignedOutHandler, signIn, signOut } from './api';
import { Field, Problems, Toaster, useSave } from './components/ui';
import { AcademiesPage } from './pages/Academies';
import { AuditPage } from './pages/Audit';
import { DashboardPage } from './pages/Dashboard';
import { DrillEditPage, DrillsPage } from './pages/Drills';
import { PositionsPage } from './pages/Positions';
import { ProgramEditPage, ProgramsPage } from './pages/Programs';
import { TechniqueEditPage, TechniquesPage } from './pages/Techniques';
import { TranslationsPage } from './pages/Translations';
import { UserPage, UsersPage } from './pages/Users';

export function App() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [checking, setChecking] = useState(hasSession());

  useEffect(() => {
    setSignedOutHandler(() => setMe(null));
    if (!hasSession()) return;
    api<MeResponse>('GET', '/me')
      .then((m) => setMe(m.role === 'ADMIN' ? m : null))
      .catch(() => setMe(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="empty">Loading…</div>;
  if (!me) return <SignIn onSignedIn={setMe} />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <rect x="1" y="6" width="16" height="6" rx="1" fill="#fff" />
              <rect x="11" y="5" width="5" height="8" fill="#1B2433" />
            </svg>
          </span>
          <span>
            BJJ Drills
            <small>Admin</small>
          </span>
        </div>
        <nav className="nav" aria-label="Sections">
          <NavLink to="/" end>
            Overview
          </NavLink>
          <div className="nav-group">Content</div>
          <NavLink to="/techniques">Techniques</NavLink>
          <NavLink to="/positions">Positions and tags</NavLink>
          <NavLink to="/programs">Programs</NavLink>
          <NavLink to="/drills">Drill animations</NavLink>
          <NavLink to="/translations">Translations</NavLink>
          <div className="nav-group">People</div>
          <NavLink to="/users">Users</NavLink>
          <NavLink to="/academies">Academies</NavLink>
          <NavLink to="/audit">Audit log</NavLink>
        </nav>
        <div className="sidebar-foot">
          <span>{me.email}</span>
          <button
            className="btn-link"
            style={{ justifySelf: 'start' }}
            onClick={async () => {
              await signOut();
              setMe(null);
            }}
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/techniques" element={<TechniquesPage />} />
          <Route path="/techniques/:id" element={<TechniqueEditPage />} />
          <Route path="/positions" element={<PositionsPage />} />
          <Route path="/programs" element={<ProgramsPage />} />
          <Route path="/programs/:id" element={<ProgramEditPage />} />
          <Route path="/drills" element={<DrillsPage />} />
          <Route path="/drills/:id" element={<DrillEditPage />} />
          <Route path="/translations" element={<TranslationsPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/:id" element={<UserPage meId={me.id} />} />
          <Route path="/academies" element={<AcademiesPage />} />
          <Route path="/audit" element={<AuditPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toaster />
    </div>
  );
}

function SignIn({ onSignedIn }: { onSignedIn: (me: MeResponse) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const save = useSave();

  async function submit(e: FormEvent) {
    e.preventDefault();
    await save.run(async () => {
      await signIn(email, password);
      const me = await api<MeResponse>('GET', '/me');
      if (me.role !== 'ADMIN') {
        await signOut();
        throw new Error('This account is not an admin. Ask an admin to give it the admin role.');
      }
      onSignedIn(me);
    });
  }

  return (
    <div className="login">
      <form className="card card-pad" onSubmit={submit}>
        <div>
          <h1>BJJ Drills Admin</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            Techniques, programs, drill animations, translations and users.
          </p>
        </div>
        <Field label="Email">
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="Password">
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <Problems items={save.problems} />
        <button className="btn btn-primary" type="submit" disabled={save.busy}>
          {save.busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="muted small" style={{ margin: 0 }}>
          On the local Docker stack: admin@bjj.local / admin-local-1.
        </p>
      </form>
      <Toaster />
    </div>
  );
}

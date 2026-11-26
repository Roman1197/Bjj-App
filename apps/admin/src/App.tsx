import { useEffect, useState, type FormEvent } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import type { MeResponse } from '@bjj/shared';
import {
  api,
  forgotPassword,
  hasSession,
  resetPassword,
  setSignedOutHandler,
  signIn,
  signOut,
} from './api';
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

type SignInStep = 'sign-in' | 'forgot' | 'reset';

/** Admin accounts only. A forgotten password is reset here, by a code sent to the email. */
function SignIn({ onSignedIn }: { onSignedIn: (me: MeResponse) => void }) {
  const [step, setStep] = useState<SignInStep>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [again, setAgain] = useState('');
  const save = useSave();

  async function enter() {
    const me = await api<MeResponse>('GET', '/me');
    if (me.role !== 'ADMIN') {
      await signOut();
      throw new Error('This account is not an admin. Ask an admin to give it the admin role.');
    }
    onSignedIn(me);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    await save.run(async () => {
      if (step === 'sign-in') {
        await signIn(email, password);
        await enter();
      } else if (step === 'forgot') {
        await forgotPassword(email);
        setPassword('');
        setStep('reset');
      } else {
        if (password !== again) throw new Error("The passwords don't match.");
        await resetPassword(email, code, password);
        await enter();
      }
    });
  }

  function go(next: SignInStep) {
    save.setProblems([]);
    setStep(next);
  }

  const emailField = (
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
  );

  return (
    <div className="login">
      <form className="card card-pad" onSubmit={submit}>
        <div>
          <h1>
            {step === 'sign-in'
              ? 'BJJ Drills Admin'
              : step === 'forgot'
                ? 'Reset your password'
                : 'Enter the code'}
          </h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            {step === 'sign-in'
              ? 'Techniques, programs, drill animations, translations and users.'
              : step === 'forgot'
                ? "Enter your account's email. We'll send a six-digit code."
                : `If there is an account for ${email}, a code is on its way. It works for 30 minutes.`}
          </p>
        </div>

        {step !== 'reset' && emailField}

        {step === 'sign-in' && (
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
        )}

        {step === 'reset' && (
          <>
            <Field label="Code from the email">
              <input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
              />
            </Field>
            <Field label="New password" hint="At least 10 characters, with a letter and a number.">
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </Field>
            <Field label="Confirm password">
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={again}
                onChange={(e) => setAgain(e.target.value)}
                required
              />
            </Field>
          </>
        )}

        <Problems items={save.problems} />
        <button className="btn btn-primary" type="submit" disabled={save.busy}>
          {step === 'sign-in'
            ? save.busy
              ? 'Signing in…'
              : 'Sign in'
            : step === 'forgot'
              ? save.busy
                ? 'Sending…'
                : 'Send code'
              : 'Set password and sign in'}
        </button>

        <div className="row">
          {step === 'sign-in' ? (
            <button type="button" className="btn-link" onClick={() => go('forgot')}>
              Forgot password?
            </button>
          ) : (
            <button type="button" className="btn-link" onClick={() => go('sign-in')}>
              Back to sign in
            </button>
          )}
          {step === 'reset' && (
            <button
              type="button"
              className="btn-link"
              onClick={() => save.run(() => forgotPassword(email), 'A new code is on its way.')}
            >
              Send a new code
            </button>
          )}
        </div>
        {step === 'sign-in' && (
          <p className="muted small" style={{ margin: 0 }}>
            On the local Docker stack: admin@bjj.local / admin-local-1. Reset emails go to Mailpit,
            at localhost:8025.
          </p>
        )}
      </form>
      <Toaster />
    </div>
  );
}

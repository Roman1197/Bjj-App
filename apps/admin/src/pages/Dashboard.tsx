import { Link } from 'react-router-dom';
import type { AdminStats, ContentLocale } from '@bjj/shared';
import { api } from '../api';
import { Loading, useLoad } from '../components/ui';

export const LANGUAGES: Record<ContentLocale, string> = {
  pt: 'Portuguese (Brazil)',
  es: 'Spanish',
  ru: 'Russian',
  he: 'Hebrew',
};

export function DashboardPage() {
  const { data, error } = useLoad(() => api<AdminStats>('GET', '/admin/stats'), []);
  if (!data) return <Loading error={error} />;
  const t = data.techniques;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Overview</h1>
          <p>
            Everything the app shows comes from here. Changes reach phones the next time the app
            loads.
          </p>
        </div>
      </div>

      <div className="grid-4">
        <Link to="/techniques" className="card stat" style={{ color: 'inherit' }}>
          <b>{t.PUBLISHED}</b>
          <span>Published techniques · {t.DRAFT + t.IN_REVIEW} in draft</span>
        </Link>
        <Link to="/programs" className="card stat" style={{ color: 'inherit' }}>
          <b>{data.programs.PUBLISHED}</b>
          <span>Published programs · {data.programs.DRAFT + data.programs.IN_REVIEW} in draft</span>
        </Link>
        <Link to="/drills" className="card stat" style={{ color: 'inherit' }}>
          <b>{data.drills}</b>
          <span>Drill animations</span>
        </Link>
        <Link to="/positions" className="card stat" style={{ color: 'inherit' }}>
          <b>{data.positions}</b>
          <span>Positions</span>
        </Link>
        <Link to="/users" className="card stat" style={{ color: 'inherit' }}>
          <b>{data.users}</b>
          <span>
            Users · {data.admins} {data.admins === 1 ? 'admin' : 'admins'}
          </span>
        </Link>
        <Link to="/academies" className="card stat" style={{ color: 'inherit' }}>
          <b>{data.academies}</b>
          <span>Academies</span>
        </Link>
      </div>

      <section className="card card-pad">
        <div className="card-head">
          <h2>Translations</h2>
          <Link to="/translations">Translate</Link>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          {data.translatable} pieces of English content. Anything untranslated shows in English in
          that language.
        </p>
        <div className="grid-4">
          {(Object.keys(LANGUAGES) as ContentLocale[]).map((l) => {
            const missing = data.missingTranslations[l];
            const done =
              data.translatable === 0 ? 1 : (data.translatable - missing) / data.translatable;
            return (
              <Link key={l} to={`/translations?missing=${l}`} style={{ color: 'inherit' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <b>{LANGUAGES[l]}</b>
                  <span className={missing ? 'muted' : 'saved-dot'}>
                    {missing ? `${missing} missing` : 'Complete'}
                  </span>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 99,
                    background: 'var(--coral-soft)',
                    marginTop: 6,
                  }}
                >
                  <div
                    style={{
                      width: `${Math.round(done * 100)}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: missing ? 'var(--coral)' : 'var(--success)',
                    }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </>
  );
}

import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ContentLocale, type AdminPage, type AdminTranslationRow } from '@bjj/shared';
import { api, qs } from '../api';
import { Loading, Pager, toast, useLoad } from '../components/ui';
import { LANGUAGES } from './Dashboard';

const LOCALES = ContentLocale.options;

export function TranslationsPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const missing = params.get('missing') ?? '';
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q, missing]);
  const { data, error } = useLoad(
    () =>
      api<AdminPage<AdminTranslationRow>>(
        'GET',
        `/admin/translations${qs({ q, missing, page, pageSize: 40 })}`,
      ),
    [q, missing, page],
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Translations</h1>
          <p>
            Every piece of English content in the app, and its translations. Untranslated text shows
            in English. Changes save when you leave a box.
          </p>
        </div>
      </div>
      <div className="card">
        <div className="card-pad toolbar">
          <input
            type="search"
            placeholder="Search any language"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search"
          />
          <select
            value={missing}
            onChange={(e) => {
              const next = new URLSearchParams(params);
              if (e.target.value) next.set('missing', e.target.value);
              else next.delete('missing');
              setParams(next, { replace: true });
            }}
            aria-label="Show"
          >
            <option value="">All texts</option>
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                Missing in {LANGUAGES[l]}
              </option>
            ))}
          </select>
        </div>
        {!data ? (
          <Loading error={error} />
        ) : data.items.length === 0 ? (
          <div className="empty">
            {missing ? 'Nothing missing. Everything here is translated.' : 'Nothing matches.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>English</th>
                  {LOCALES.map((l) => (
                    <th key={l}>{LANGUAGES[l]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => (
                  <tr key={row.source} className="tr-row">
                    <td>
                      <div>{row.source}</div>
                      <div className="muted small">{row.where[0]}</div>
                    </td>
                    {LOCALES.map((l) => (
                      <td key={l}>
                        <TranslationBox
                          source={row.source}
                          locale={l}
                          initial={row.translations[l]}
                        />
                      </td>
                    ))}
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

function TranslationBox({
  source,
  locale,
  initial,
}: {
  source: string;
  locale: ContentLocale;
  initial: string | null;
}) {
  const [value, setValue] = useState(initial ?? '');
  const [saved, setSaved] = useState(initial ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  useEffect(() => {
    setValue(initial ?? '');
    setSaved(initial ?? '');
  }, [initial]);

  async function commit() {
    const text = value.trim();
    if (text === saved) return;
    setState('saving');
    try {
      await api('PUT', '/admin/translations', { locale, source, text });
      setSaved(text);
      setState('saved');
    } catch (e) {
      setState('idle');
      toast(e instanceof Error ? e.message : 'Not saved', true);
    }
  }

  return (
    <div>
      <textarea
        dir={locale === 'he' ? 'rtl' : 'ltr'}
        lang={locale}
        className={value.trim() ? '' : 'missing'}
        value={value}
        rows={Math.min(4, Math.max(1, Math.ceil(source.length / 38)))}
        aria-label={`${LANGUAGES[locale]} for: ${source}`}
        onChange={(e) => {
          setValue(e.target.value);
          setState('idle');
        }}
        onBlur={commit}
      />
      {state === 'saving' && <span className="muted small">Saving…</span>}
      {state === 'saved' && <span className="saved-dot">Saved</span>}
    </div>
  );
}

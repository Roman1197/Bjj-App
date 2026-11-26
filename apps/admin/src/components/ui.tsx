import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../api';

/** Loads with [load] whenever [deps] change; `reload` runs it again after a save. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const latest = useRef(0);
  useEffect(() => {
    const run = ++latest.current;
    setError(null);
    load()
      .then((d) => run === latest.current && setData(d))
      .catch(
        (e: unknown) =>
          run === latest.current && setError(e instanceof Error ? e.message : String(e)),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data, setData, error, reload };
}

let showToast: (message: string, bad?: boolean) => void = () => {};

export function toast(message: string, bad = false): void {
  showToast(message, bad);
}

export function Toaster() {
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    showToast = (text, bad = false) => {
      setMessage({ text, bad });
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(null), 3200);
    };
    return () => clearTimeout(timer);
  }, []);
  return message ? (
    <div className={`toast${message.bad ? ' bad' : ''}`} role="status">
      {message.text}
    </div>
  ) : null;
}

/** Runs a save: shows the API's reasons on failure, a toast on success. */
export function useSave() {
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const run = useCallback(
    async <T,>(action: () => Promise<T>, done?: string): Promise<T | null> => {
      setBusy(true);
      setProblems([]);
      try {
        const result = await action();
        if (done) toast(done);
        return result;
      } catch (e) {
        if (e instanceof ApiError && e.fields.length > 0) {
          setProblems(
            e.fields.map((f) =>
              f.path && f.path !== 'steps' ? `${f.path}: ${f.message}` : f.message,
            ),
          );
        } else {
          setProblems([e instanceof Error ? e.message : String(e)]);
        }
        return null;
      } finally {
        setBusy(false);
      }
    },
    [],
  );
  return { busy, problems, run, setProblems };
}

export function Problems({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="errors" role="alert">
      {items.length === 1 ? (
        items[0]
      ) : (
        <>
          Not saved:
          <ul>
            {items.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function Loading({ error }: { error?: string | null }) {
  return error ? <div className="errors">{error}</div> : <div className="empty">Loading…</div>;
}

export function Pill({ value, label }: { value: string; label?: string }) {
  return (
    <span className={`pill pill-${value}`}>{label ?? value.replace('_', ' ').toLowerCase()}</span>
  );
}

/** A labelled control. The hint sits outside the label, so the control's name is the label alone. */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="field-wrap">
      <label className="field">
        {label}
        {children}
      </label>
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

/** A list of short texts, one per line in a box: key details, common mistakes, aliases. */
export function LinesField({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <Field label={label} hint={hint ?? 'One per line.'}>
      <textarea
        value={value.join('\n')}
        rows={Math.max(3, value.length + 1)}
        onChange={(e) => onChange(e.target.value.split('\n'))}
      />
    </Field>
  );
}

export function Pager({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (p: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="pager">
      <span>
        {total === 0
          ? 'Nothing'
          : `${(page - 1) * pageSize + 1}–${Math.min(total, page * pageSize)} of ${total}`}
      </span>
      <span className="row">
        <button className="btn btn-small" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </button>
        <button className="btn btn-small" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </button>
      </span>
    </div>
  );
}

/** A destructive button that asks once, in place: the first click arms it, the second acts. */
export function ConfirmButton({
  label,
  confirm,
  onConfirm,
  small,
}: {
  label: string;
  confirm: string;
  onConfirm: () => void;
  small?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      className={`btn btn-danger${small ? ' btn-small' : ''}`}
      onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}
    >
      {armed ? confirm : label}
    </button>
  );
}

export function date(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function day(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

export function words(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
}

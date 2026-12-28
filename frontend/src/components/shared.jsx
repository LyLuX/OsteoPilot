import PaginationControls from './PaginationControls.jsx';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from './pageSizes.js';
import { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { PageHeadingContext } from './PageHeadingContext.js';
import { apiFieldErrors, FormControl } from './BootstrapForm.jsx';
import { api, errorMessage } from '../api/client.js';
import { useNotifications } from '../notifications/Notifications.jsx';
export function Alert({ children, success = false }) {
  return children ? (
    <div
      role={success ? 'status' : 'alert'}
      className={'alert ' + (success ? 'alert-success' : 'alert-danger')}
    >
      {children}
    </div>
  ) : null;
}
export function Field({ label, name, value, onChange, type = 'text', required = false, ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required ? ' *' : ''}
      </label>
      <FormControl
        {...props}
        {...(type === 'date' ? { label } : {})}
        id={id}
        name={name}
        value={value ?? ''}
        onChange={(e) => onChange(name, e.target.value)}
        type={type}
        required={required}
      />
    </div>
  );
}
export function useTask() {
  const notify = useNotifications();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const run = async (work, successMessage, tone = 'success') => {
    setBusy(true);
    setError('');
    setMessage('');
    setFieldErrors({});
    try {
      const value = await work();
      if (successMessage && value !== false) {
        setMessage(successMessage);
        notify({ message: successMessage, tone });
      }
      return value;
    } catch (err) {
      const message = errorMessage(err, { includeFields: false });
      setError(message);
      notify({ message, tone: 'danger' });
      setFieldErrors(apiFieldErrors(err));
      return undefined;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, message, fieldErrors, run, setError, setMessage };
}
export function useResource(path, params = {}, enabled = true) {
  const notify = useNotifications();
  const encoded = JSON.stringify(params);
  const [snapshot, setSnapshot] = useState({ data: null, key: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const requestKey = JSON.stringify([path, encoded, revision, enabled]);
  useEffect(() => {
    let active = true;
    if (!enabled) {
      setSnapshot({ data: null, key: requestKey });
      setLoading(false);
      setError('');
      return undefined;
    }
    setLoading(true);
    setError('');
    setFieldErrors({});
    api
      .get(path, JSON.parse(encoded))
      .then((value) => {
        if (active) setSnapshot({ data: value, key: requestKey });
      })
      .catch((err) => {
        if (active) {
          const message = errorMessage(err, { includeFields: false });
          setError(message);
          notify({ message, tone: 'danger' });
          setFieldErrors(apiFieldErrors(err));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path, encoded, revision, notify, enabled, requestKey]);
  return {
    data: snapshot.data,
    current: snapshot.key === requestKey,
    error,
    fieldErrors,
    loading,
    reload: () => setRevision((v) => v + 1),
  };
}
export function ResourceState({ resource }) {
  return (
    <>
      {resource.error && !resource.loading && (
        <div className="empty-state">
          <p>Le chargement a échoué.</p>
          <button type="button" className="btn btn-outline-secondary" onClick={resource.reload}>
            Réessayer
          </button>
        </div>
      )}
      {resource.loading && (
        <p role="status" className="muted">
          Chargement…
        </p>
      )}
    </>
  );
}
/** @param {import('./pageSizes.js').PageSize} [initialLimit=25] Nombre d’éléments par page. */
export function usePagination(initialLimit = DEFAULT_PAGE_SIZE) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(() => {
    if (!PAGE_SIZES.includes(initialLimit)) {
      if (import.meta.env.PROD) return DEFAULT_PAGE_SIZE;
      throw new RangeError(
        `usePagination : taille de page invalide (${initialLimit}). Valeurs autorisées : ${PAGE_SIZES.join(', ')}.`,
      );
    }
    return initialLimit;
  });
  return { page, setPage, limit, setLimit };
}
export function Pagination({
  data,
  page,
  setPage,
  limit,
  setLimit,
  disabled = false,
  itemLabel = 'résultat(s)',
  showPageSummary = true,
}) {
  return (
    <PaginationControls
      pagination={data ? { ...data, page, limit } : undefined}
      limit={limit}
      onPageChange={setPage}
      disabled={disabled}
      itemLabel={itemLabel}
      showPageSummary={showPageSummary}
      onLimitChange={(value) => {
        setLimit(value);
        setPage(1);
      }}
    />
  );
}
export function Panel({ children, className = '' }) {
  return <section className={'panel ' + className}>{children}</section>;
}
export function PageTitle({ eyebrow, title = '', children = null }) {
  const setHeading = useContext(PageHeadingContext);
  useLayoutEffect(() => {
    if (!setHeading) return undefined;
    setHeading(eyebrow);
    return () => setHeading('');
  }, [eyebrow, setHeading]);
  if (setHeading && !title && !children) return null;
  return (
    <header
      className={
        'page-heading d-flex justify-content-between mb-3' + (title ? '' : ' page-heading-inline')
      }
    >
      <div>
        {!setHeading && <p className="eyebrow">{eyebrow}</p>}
        {title && <h1 className="mb-0">{title}</h1>}
      </div>
      {children}
    </header>
  );
}
export function ConfirmDialog({ title, children, onConfirm, onCancel, busy, tone = 'danger' }) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    cancel.current.focus();
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" onCancel={onCancel}>
      <h2 id="confirm-title">{title}</h2>
      <p>{children}</p>
      <div className="actions">
        <button className={'btn btn-outline-' + tone} onClick={onConfirm} disabled={busy}>
          Confirmer
        </button>
        <button
          ref={cancel}
          className="btn btn-outline-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Annuler
        </button>
      </div>
    </dialog>
  );
}

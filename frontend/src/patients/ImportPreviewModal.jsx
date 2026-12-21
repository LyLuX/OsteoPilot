import { useEffect, useId, useRef } from 'react';
import { Alert } from '../components/shared.jsx';

function PatientList({ title, count, patients, empty }) {
  return (
    <details className="import-preview-section">
      <summary>
        {title} ({count})
      </summary>
      {patients.length ? (
        <ul className="import-preview-list" tabIndex={0} aria-label={title}>
          {patients.map((patient, index) => (
            <li key={patient.line ?? index}>
              Ligne {patient.line} : {patient.lastName} {patient.firstName}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{empty}</p>
      )}
    </details>
  );
}

export default function ImportPreviewModal({
  preview,
  loading,
  error,
  busy,
  onCancel,
  onConfirm,
  returnFocusRef,
}) {
  const titleId = useId();
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    const trigger = returnFocusRef.current;
    node.showModal();
    return () => {
      node.close();
      trigger?.focus();
    };
  }, [returnFocusRef]);
  return (
    <dialog
      ref={dialog}
      className="import-preview-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id={titleId}>Aperçu de l’importation</h2>
      <div aria-busy={loading || busy}>
        {loading && (
          <p role="status" className="d-flex align-items-center gap-2">
            <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            Génération de l’aperçu…
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {preview && (
          <>
            <p>
              {preview.total} ligne{preview.total > 1 ? 's' : ''} analysée
              {preview.total > 1 ? 's' : ''}.
            </p>
            {preview.errors.length > 0 && (
              <Alert>
                <ul>
                  {preview.errors.map((entry, index) => (
                    <li key={index}>
                      Ligne {entry.line} :{' '}
                      {entry.reason || 'champs invalides : ' + entry.fields.join(', ')}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}
            <PatientList
              title="Doublons ignorés"
              count={preview.skipped}
              patients={preview.duplicates}
              empty="Aucun doublon."
            />
            <PatientList
              title="Patients à importer"
              count={preview.toImport}
              patients={preview.preview}
              empty="Aucun nouveau patient à importer."
            />
            <p className="muted">
              Les nouvelles fiches seront créées ensemble. Les doublons seront ignorés. Toute autre
              erreur annule l’import.
            </p>
          </>
        )}
        {busy && (
          <p role="status" className="d-flex align-items-center gap-2">
            <span className="spinner-border spinner-border-sm" aria-hidden="true" />
            Importation en cours…
          </p>
        )}
      </div>
      <div className="actions">
        <button
          type="button"
          className="btn btn-outline-secondary"
          disabled={busy}
          onClick={onCancel}
        >
          Annuler
        </button>
        <button
          type="button"
          className="btn btn-outline-success"
          disabled={loading || busy || !preview?.valid}
          onClick={onConfirm}
        >
          Confirmer l’import
        </button>
      </div>
    </dialog>
  );
}

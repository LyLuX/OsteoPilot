import { FormControl } from '../components/BootstrapForm.jsx';
import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../api/client.js';
import { createRequestId } from '../api/request-id.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useNotifications } from '../notifications/Notifications.jsx';
import { ConfirmDialog, PageTitle, Panel, useTask } from '../components/shared.jsx';
import ImportPreviewModal from './ImportPreviewModal.jsx';
export default function TransferPage() {
  const { can } = useAuth();
  const task = useTask();
  const notify = useNotifications();
  const [csv, setCsv] = useState('');
  const [fileError, setFileError] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const previewRequest = useRef(null);
  const importing = useRef(false);
  useEffect(() => () => previewRequest.current?.abort(), []);
  const [confirm, setConfirm] = useState('');
  const key = useRef(null);
  if (key.current === null) key.current = createRequestId();
  const fileInput = useRef(null);
  const closePreview = () => {
    if (importing.current) return;
    previewRequest.current?.abort();
    previewRequest.current = null;
    setPreviewOpen(false);
    setLoadingPreview(false);
    setPreview(null);
    setPreviewError('');
    setCsv('');
    if (fileInput.current) fileInput.current.value = '';
  };
  const load = async (file) => {
    previewRequest.current?.abort();
    setPreview(null);
    setCsv('');
    setFileError('');
    key.current = createRequestId();
    if (!file) return;
    if (file.size > 512 * 1024) {
      task.setError('');
      setFileError('Le fichier dépasse 512 Kio.');
      return;
    }
    const controller = new AbortController();
    previewRequest.current = controller;
    setPreviewError('');
    setPreviewOpen(true);
    setLoadingPreview(true);
    try {
      let text;
      try {
        const bytes = await file.arrayBuffer();
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      } catch {
        if (!controller.signal.aborted)
          setPreviewError('Choisissez un fichier CSV encodé en UTF-8.');
        return;
      }
      if (controller.signal.aborted) return;
      const result = await api.post(
        '/patients/import/preview',
        { csv: text },
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setCsv(text);
      setPreview(result);
    } catch (error) {
      if (!controller.signal.aborted) {
        const message = errorMessage(error);
        setPreviewError(message);
        notify({ message, tone: 'danger' });
      }
    } finally {
      if (previewRequest.current === controller) setLoadingPreview(false);
    }
  };
  const commit = async () => {
    if (importing.current || loadingPreview || !preview?.valid) return;
    importing.current = true;
    const result = await task.run(() =>
      api.post(
        '/patients/import',
        { csv, fingerprint: preview.fingerprint },
        { headers: { 'Idempotency-Key': key.current } },
      ),
    );
    importing.current = false;
    if (result) {
      notify({
        message: `Import terminé : ${result.imported} fiche${result.imported > 1 ? 's' : ''} créée${result.imported > 1 ? 's' : ''}, ${result.skipped} doublon${result.skipped > 1 ? 's' : ''} ignoré${result.skipped > 1 ? 's' : ''}.`,
        tone: 'success',
      });
      closePreview();
    }
  };
  const exportFile = async () => {
    const result = await task.run(
      async () => {
        const blob = await api.post('/patients/export', {}, { responseType: 'blob' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'osteopilot-patients.csv';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        return true;
      },
      'Export téléchargé. Conservez ce fichier dans un espace protégé.',
      'info',
    );
    if (result) setConfirm('');
  };
  return (
    <>
      <PageTitle eyebrow="Gestion patientèle" title="Importer / Exporter une patientèle" />
      <div className="form-grid">
        {can('patients.import') && (
          <Panel>
            <h2>Importer un CSV</h2>
            <p>
              UTF-8, virgules, 512 Kio et 1 000 lignes maximum. Colonnes obligatoires, dans cet
              ordre :
            </p>
            <code className="csv-columns">lastName,firstName,phone,email,address</code>
            <p className="muted">
              Nom et prénom requis. Les noms sont enregistrés en majuscules et les prénoms avec leur
              première lettre en majuscule, le reste en minuscules. Les autres valeurs peuvent être
              vides. Les doublons déjà présents ou répétés dans le fichier sont ignorés, sans
              écrasement. Les autres erreurs bloquent l’import.
            </p>
            <label className="field">
              <span>Fichier de patientèle</span>
              <FormControl
                name="csv"
                error={fileError || task.fieldErrors.csv}
                ref={fileInput}
                className="form-control"
                type="file"
                accept=".csv,text/csv"
                disabled={task.busy || previewOpen}
                onChange={(e) => load(e.target.files[0])}
              />
            </label>
          </Panel>
        )}
        {can('patients.export') && (
          <Panel>
            <h2>Exporter la patientèle</h2>
            <p>
              Téléchargez les coordonnées administratives des patients actifs au format CSV UTF-8.
            </p>
            <p className="muted">
              L’export est journalisé et limité à 10 000 fiches. Les cellules pouvant être
              interprétées comme des formules sont neutralisées.
            </p>
            <button
              className="btn btn-outline-info"
              disabled={task.busy || previewOpen}
              onClick={() => setConfirm('export')}
            >
              Télécharger le CSV
            </button>
          </Panel>
        )}
      </div>
      {previewOpen && (
        <ImportPreviewModal
          preview={preview}
          loading={loadingPreview}
          error={previewError}
          busy={task.busy}
          onCancel={closePreview}
          onConfirm={commit}
          returnFocusRef={fileInput}
        />
      )}
      {confirm && (
        <ConfirmDialog
          tone="info"
          title="Exporter des données personnelles ?"
          onCancel={() => setConfirm('')}
          busy={task.busy}
          onConfirm={exportFile}
        >
          Vous êtes responsable de la conservation sécurisée du fichier téléchargé.
        </ConfirmDialog>
      )}
    </>
  );
}

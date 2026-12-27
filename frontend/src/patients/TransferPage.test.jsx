import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import TransferPage from './TransferPage.jsx';
import { NotificationProvider } from '../notifications/Notifications.jsx';

const mocks = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('../api/client.js', async (original) => ({
  ...(await original()),
  api: { post: mocks.post },
}));
vi.mock('../auth/AuthContext.jsx', () => ({ useAuth: () => ({ can: () => true }) }));

beforeEach(() => mocks.post.mockReset());

function renderPage() {
  render(
    <NotificationProvider>
      <TransferPage />
    </NotificationProvider>,
  );
}

function csvFile() {
  const file = new File(
    ['lastName,firstName,phone,email,address\nTest,Fictif,,,'],
    'patients.csv',
    { type: 'text/csv' },
  );
  // jsdom ne fournit pas toutes les méthodes récentes de File.
  file.arrayBuffer = async () =>
    new TextEncoder().encode('lastName,firstName,phone,email,address\nTest,Fictif,,,').buffer;
  return file;
}

async function loadCsv(preview) {
  mocks.post.mockResolvedValueOnce({ duplicates: [], ...preview });
  renderPage();
  const file = csvFile();
  await userEvent.upload(screen.getByLabelText('Fichier de patientèle'), file);
  await screen.findByText(`${preview.total} lignes analysées.`);
}

test('doublons non bloquants et notification fondée sur le résultat confirmé', async () => {
  await loadCsv({
    valid: true,
    total: 3,
    toImport: 2,
    skipped: 1,
    errors: [],
    preview: [{ line: 3, lastName: 'TEST', firstName: 'Fictif' }],
    duplicates: [{ line: 2, lastName: 'DUPONT', firstName: 'Élodie' }],
    fingerprint: 'abc',
  });
  const dialog = screen.getByRole('dialog', { name: 'Aperçu de l’importation' });
  const duplicates = within(dialog).getByText('Doublons ignorés (1)');
  const imports = within(dialog).getByText('Patients à importer (2)');
  expect(duplicates.closest('details')).not.toHaveAttribute('open');
  expect(imports.closest('details')).not.toHaveAttribute('open');
  await userEvent.click(duplicates);
  expect(within(dialog).getByText('Ligne 2 : DUPONT Élodie')).toBeVisible();
  await userEvent.click(imports);
  expect(within(dialog).getByText('Ligne 3 : TEST Fictif')).toBeVisible();
  const button = screen.getByRole('button', { name: 'Confirmer l’import' });
  expect(button.nextElementSibling).toBe(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(button).toBeEnabled();
  mocks.post.mockResolvedValueOnce({ imported: 1, skipped: 2 });
  await userEvent.click(button);
  expect(
    await screen.findByText('Import terminé : 1 fiche créée, 2 doublons ignorés.'),
  ).toBeInTheDocument();
  expect(mocks.post).toHaveBeenLastCalledWith(
    '/patients/import',
    expect.objectContaining({ fingerprint: 'abc' }),
    expect.objectContaining({ headers: { 'Idempotency-Key': expect.any(String) } }),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Fichier de patientèle')).toHaveFocus();
});

test('un fichier entièrement en doublon reste confirmable', async () => {
  await loadCsv({
    valid: true,
    total: 2,
    toImport: 0,
    skipped: 2,
    errors: [],
    preview: [],
    fingerprint: 'abc',
  });
  expect(screen.getByText('Patients à importer (0)')).toBeInTheDocument();
  expect(screen.getByText('Doublons ignorés (2)')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Confirmer l’import' })).toBeEnabled();
});

test('loader et annulation pendant la génération : réponse tardive ignorée', async () => {
  let resolvePreview;
  mocks.post.mockReturnValueOnce(
    new Promise((resolve) => {
      resolvePreview = resolve;
    }),
  );
  renderPage();
  await userEvent.upload(screen.getByLabelText('Fichier de patientèle'), csvFile());
  const dialog = screen.getByRole('dialog');
  expect(within(dialog).getByRole('status')).toHaveTextContent('Génération de l’aperçu…');
  expect(within(dialog).getByRole('button', { name: 'Confirmer l’import' })).toBeDisabled();
  const signal = mocks.post.mock.calls[0][2].signal;
  await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(signal.aborted).toBe(true);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Fichier de patientèle')).toHaveValue('');
  expect(screen.getByLabelText('Fichier de patientèle')).toHaveFocus();
  await act(async () =>
    resolvePreview({
      valid: true,
      total: 1,
      toImport: 1,
      skipped: 0,
      preview: [],
      duplicates: [],
      errors: [],
    }),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(mocks.post).toHaveBeenCalledTimes(1);
});

test('annuler un aperçu prêt permet de recharger le même fichier sans import', async () => {
  const preview = { valid: true, total: 2, toImport: 2, skipped: 0, errors: [], preview: [] };
  await loadCsv(preview);
  const input = screen.getByLabelText('Fichier de patientèle');
  await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  mocks.post.mockResolvedValueOnce({ duplicates: [], ...preview });
  await userEvent.upload(input, csvFile());
  expect(await screen.findByText('2 lignes analysées.')).toBeInTheDocument();
  expect(mocks.post.mock.calls.map(([url]) => url)).toEqual([
    '/patients/import/preview',
    '/patients/import/preview',
  ]);
});

test('échec de génération : erreur dans la modale, confirmation désactivée', async () => {
  mocks.post.mockRejectedValueOnce({ response: { data: { error: { message: 'CSV invalide.' } } } });
  renderPage();
  await userEvent.upload(screen.getByLabelText('Fichier de patientèle'), csvFile());
  const dialog = screen.getByRole('dialog');
  expect(await within(dialog).findByText('CSV invalide.', { selector: 'p' })).toBeInTheDocument();
  expect(within(dialog).queryByText('Génération de l’aperçu…')).not.toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Confirmer l’import' })).toBeDisabled();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('pendant l’import, annulation et Échap sont bloqués ; échec réessayable avec la même clé', async () => {
  await loadCsv({
    valid: true,
    total: 2,
    toImport: 2,
    skipped: 0,
    errors: [],
    preview: [],
    fingerprint: 'abc',
  });
  let rejectImport;
  mocks.post.mockReturnValueOnce(
    new Promise((_, reject) => {
      rejectImport = reject;
    }),
  );
  const dialog = screen.getByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmer l’import' }));
  expect(within(dialog).getByRole('button', { name: 'Annuler' })).toBeDisabled();
  expect(within(dialog).getByRole('status')).toHaveTextContent('Importation en cours…');
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  const firstKey = mocks.post.mock.calls[1][2].headers['Idempotency-Key'];
  await act(async () => rejectImport(new Error('indisponible')));
  expect(within(dialog).getByRole('button', { name: 'Confirmer l’import' })).toBeEnabled();
  mocks.post.mockResolvedValueOnce({ imported: 2, skipped: 0 });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmer l’import' }));
  expect(mocks.post.mock.calls[2][2].headers['Idempotency-Key']).toBe(firstKey);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('les autres erreurs restent bloquantes avec rapport par ligne', async () => {
  await loadCsv({
    valid: false,
    total: 2,
    toImport: 0,
    skipped: 1,
    errors: [{ line: 3, fields: ['firstName'] }],
    preview: [],
    fingerprint: 'abc',
  });
  expect(screen.getByText('Ligne 3 : champs invalides : firstName')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Confirmer l’import' })).toBeDisabled();
});

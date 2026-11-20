import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import TransferPage from './TransferPage.jsx';
import { NotificationProvider } from '../notifications/Notifications.jsx';

const mocks = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('../api/client.js', () => ({ api: { post: mocks.post } }));
vi.mock('../auth/AuthContext.jsx', () => ({ useAuth: () => ({ can: () => true }) }));

beforeEach(() => mocks.post.mockReset());

async function loadCsv(preview) {
  mocks.post.mockResolvedValueOnce(preview);
  render(
    <NotificationProvider>
      <TransferPage />
    </NotificationProvider>,
  );
  const file = new File(
    ['lastName,firstName,phone,email,address\nTest,Fictif,,,'],
    'patients.csv',
    { type: 'text/csv' },
  );
  // jsdom ne fournit pas toutes les méthodes récentes de File.
  file.arrayBuffer = async () =>
    new TextEncoder().encode('lastName,firstName,phone,email,address\nTest,Fictif,,,').buffer;
  await userEvent.upload(screen.getByLabelText('Fichier de patientèle'), file);
  await screen.findByRole('heading', { name: `Aperçu : ${preview.total} lignes` });
}

test('doublons non bloquants et notification fondée sur le résultat confirmé', async () => {
  await loadCsv({
    valid: true,
    total: 3,
    toImport: 2,
    skipped: 1,
    errors: [],
    preview: [{ lastName: 'Test', firstName: 'Fictif' }],
    fingerprint: 'abc',
  });
  expect(screen.getByText('2 fiches à créer, 1 doublon ignoré.')).toBeInTheDocument();
  const button = screen.getByRole('button', { name: 'Confirmer l’import' });
  expect(button).toBeEnabled();
  await userEvent.click(button);
  mocks.post.mockResolvedValueOnce({ imported: 1, skipped: 2 });
  await userEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmer' }),
  );
  expect(
    await screen.findByText('Import terminé : 1 fiche créée, 2 doublons ignorés.'),
  ).toBeInTheDocument();
  expect(mocks.post).toHaveBeenLastCalledWith(
    '/patients/import',
    expect.objectContaining({ fingerprint: 'abc' }),
    expect.objectContaining({ headers: { 'Idempotency-Key': expect.any(String) } }),
  );
  expect(screen.queryByText(/Aperçu :/)).not.toBeInTheDocument();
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
  expect(screen.getByText('0 fiche à créer, 2 doublons ignorés.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Confirmer l’import' })).toBeEnabled();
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

import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { permissions } from '../../../src/modules/permissions/permissions.js';
import PermissionsPage from './PermissionsPage.jsx';

const mocks = vi.hoisted(() => ({ can: vi.fn(), get: vi.fn(), put: vi.fn() }));
vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: () => ({ can: mocks.can, user: { roleIds: [] } }),
}));
vi.mock('../api/client.js', async (original) => ({
  ...(await original()),
  api: { get: mocks.get, put: mocks.put },
}));

const items = permissions.map((name) => ({ name, id: crypto.randomUUID() }));
const role = { id: crypto.randomUUID(), name: 'Accueil', permissionIds: [] };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.can.mockReturnValue(true);
  mocks.get.mockImplementation(async (path) => ({
    items: path === '/permissions' ? items : [role],
  }));
});

test('la liste en lecture seule décrit chaque permission sans afficher les codes', async () => {
  mocks.can.mockImplementation((name) => name !== 'roles.read');
  render(<PermissionsPage />);
  const list = await screen.findByRole('list');
  await waitFor(() =>
    expect(within(list).getAllByRole('listitem')).toHaveLength(permissions.length),
  );
  for (const code of permissions) expect(document.body).not.toHaveTextContent(code);
  expect(screen.getByText('Consulter les rôles')).toBeVisible();
  expect(mocks.get).not.toHaveBeenCalledWith('/roles', expect.anything());
});

test('les libellés distinguent les annulations et la sauvegarde conserve les identifiants', async () => {
  const user = userEvent.setup();
  mocks.can.mockImplementation((name) => name !== 'payments.deposit.cancel.deposit');
  render(<PermissionsPage />);
  await screen.findByRole('option', { name: role.name });
  await user.selectOptions(screen.getByRole('combobox'), role.id);
  const single = await screen.findByRole('checkbox', {
    name: 'Annuler le dépôt d’un seul paiement',
  });
  expect(screen.getByRole('checkbox', { name: /Annuler un dépôt entier/ })).toBeDisabled();
  await user.click(single);
  await user.click(screen.getByRole('button', { name: 'Enregistrer les permissions' }));
  expect(mocks.put).toHaveBeenCalledWith('/roles/' + role.id + '/permissions', {
    permissionIds: [items.find((p) => p.name === 'payments.deposit.cancel.paiement').id],
  });
});

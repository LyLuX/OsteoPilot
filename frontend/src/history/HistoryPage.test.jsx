import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { NotificationProvider } from '../notifications/Notifications.jsx';
import HistoryPage from './HistoryPage.jsx';
const mocks = vi.hoisted(() => ({
  get: vi.fn(async (path) =>
    path === '/history/options'
      ? {
          actors: [{ id: 'actor-1', label: 'Camille Exemple' }],
          actions: [
            'patients.import',
            'payments.bank-deposit.mark',
            'payments.deposit-slip.recover',
          ],
          entities: ['patient', 'payment'],
        }
      : { items: [], pagination: { total: 0, totalPages: 1 } },
  ),
}));
vi.mock('../api/client.js', async (original) => ({
  ...(await original()),
  api: { get: mocks.get },
}));
test('historique : composant partagé, validation des dates conservée et application des filtres', async () => {
  render(
    <NotificationProvider>
      <HistoryPage />
    </NotificationProvider>,
  );
  expect(screen.getByRole('region', { name: 'Recherche et filtres' })).toBeInTheDocument();
  await screen.findByText('Aucune action pour ces filtres.');
  expect(screen.getByRole('combobox', { name: 'Utilisateur' })).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Action' })).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Catégorie' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Filtrer' })).not.toBeInTheDocument();
  const panel = screen.getByRole('region', { name: 'Recherche et filtres' });
  expect(within(panel).getByRole('button', { name: 'Effacer' })).toBeInTheDocument();
  mocks.get.mockClear();
  fireEvent.change(screen.getByLabelText('Du (UTC)'), { target: { value: '2026-10-29' } });
  expect(mocks.get).toHaveBeenLastCalledWith('/history', {
    from: '2026-10-29',
    page: 1,
    limit: 25,
  });
  mocks.get.mockClear();
  fireEvent.change(screen.getByLabelText('Au (UTC)'), { target: { value: '2026-10-28' } });
  expect(screen.getByLabelText('Au (UTC)')).toHaveClass('is-invalid');
  expect(
    screen.getByText('La date de fin doit être égale ou postérieure à la date de début.'),
  ).toBeInTheDocument();
  expect(mocks.get).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Au (UTC)'), { target: { value: '2026-10-30' } });
  expect(screen.getByLabelText('Au (UTC)')).not.toHaveClass('is-invalid');
  expect(mocks.get).toHaveBeenLastCalledWith(
    '/history',
    expect.objectContaining({ from: '2026-10-29', to: '2026-10-30', page: 1 }),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Effacer' }));
  expect(screen.getByLabelText('Du (UTC)')).toHaveValue('');
  expect(mocks.get).toHaveBeenLastCalledWith('/history', { page: 1, limit: 25 });
});

test('le calendrier applique et efface une date immédiatement sans perdre les autres filtres', async () => {
  render(
    <NotificationProvider>
      <HistoryPage />
    </NotificationProvider>,
  );
  await screen.findByRole('option', { name: 'Camille Exemple' });
  await userEvent.selectOptions(screen.getByLabelText('Utilisateur'), 'actor-1');
  fireEvent.change(screen.getByLabelText('Du (UTC)'), { target: { value: '2026-10-29' } });
  await userEvent.click(screen.getByRole('button', { name: 'Calendrier : Du (UTC)' }));
  await userEvent.click(screen.getByRole('button', { name: 'vendredi 30 octobre 2026' }));
  expect(mocks.get).toHaveBeenLastCalledWith('/history', {
    actorId: 'actor-1',
    from: '2026-10-30',
    page: 1,
    limit: 25,
  });
  await userEvent.click(screen.getByRole('button', { name: 'Calendrier : Du (UTC)' }));
  await userEvent.click(
    within(screen.getByRole('region', { name: 'Choisir une date : Du (UTC)' })).getByRole(
      'button',
      { name: 'Effacer' },
    ),
  );
  expect(mocks.get).toHaveBeenLastCalledWith('/history', {
    actorId: 'actor-1',
    page: 1,
    limit: 25,
  });
});

test('un ancien bordereau reconstitué explique la reprise sans nouveau dépôt et compte ses paiements', async () => {
  mocks.get.mockImplementationOnce(async () => ({
    items: [
      {
        id: 'recovered-slip-audit',
        actorId: null,
        actorName: null,
        action: 'payments.deposit-slip.recover',
        entity: 'deposit-slip',
        count: 3,
        createdAt: '2026-11-26T12:00:00Z',
      },
    ],
    pagination: { total: 1, totalPages: 1 },
  }));
  render(
    <NotificationProvider>
      <HistoryPage />
    </NotificationProvider>,
  );
  expect(
    await screen.findByRole('cell', {
      name: /Reconstitution automatique d’un ancien bordereau de remise/,
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByText(
      'Bordereau recréé à partir d’une ancienne remise, sans nouveau dépôt en banque.',
    ),
  ).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: '3 paiements sur le bordereau' })).toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText('Action'), 'payments.deposit-slip.recover');
  expect(
    screen.getByRole('option', {
      name: 'Reconstitution automatique d’un ancien bordereau de remise',
    }),
  ).toBeInTheDocument();
  expect(mocks.get).toHaveBeenLastCalledWith('/history', {
    action: 'payments.deposit-slip.recover',
    page: 1,
    limit: 25,
  });
});

test('les listes proposent des libellés français et appliquent les valeurs exactes à la première page', async () => {
  render(
    <NotificationProvider>
      <HistoryPage />
    </NotificationProvider>,
  );
  await screen.findByRole('option', { name: 'Camille Exemple' });
  await userEvent.selectOptions(screen.getByLabelText('Utilisateur'), 'actor-1');
  expect(mocks.get).toHaveBeenLastCalledWith('/history', {
    actorId: 'actor-1',
    page: 1,
    limit: 25,
  });
  await userEvent.selectOptions(screen.getByLabelText('Action'), 'payments.bank-deposit.mark');
  await userEvent.selectOptions(screen.getByLabelText('Catégorie'), 'payment');
  expect(mocks.get).toHaveBeenLastCalledWith(
    '/history',
    expect.objectContaining({
      actorId: 'actor-1',
      action: 'payments.bank-deposit.mark',
      entity: 'payment',
      page: 1,
    }),
  );
  expect(
    screen.getByRole('option', { name: 'Remise en banque d’un paiement' }),
  ).toBeInTheDocument();
});

test('les lignes expliquent l’action, son auteur et sa portée sans UUID dans la lecture principale', async () => {
  mocks.get.mockImplementationOnce(async () => ({
    items: [
      {
        id: 'event-uuid',
        actorId: 'user-uuid',
        actorName: 'Camille Exemple',
        action: 'patients.import',
        entity: 'patient',
        count: 12,
        createdAt: '2026-11-26T12:00:00Z',
      },
    ],
    pagination: { total: 1, totalPages: 1 },
  }));
  render(
    <NotificationProvider>
      <HistoryPage />
    </NotificationProvider>,
  );
  expect(await screen.findByText('12 patients importés')).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: /Import de patients/ })).toBeInTheDocument();
  expect(screen.getByRole('cell', { name: 'Camille Exemple' })).toBeInTheDocument();
  expect(screen.getByText('user-uuid').closest('details')).not.toHaveAttribute('open');
});

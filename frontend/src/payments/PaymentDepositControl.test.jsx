import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import PaymentDepositControl from './PaymentDepositControl.jsx';
import { NotificationProvider } from '../notifications/Notifications.jsx';
const mocks = vi.hoisted(() => ({ patch: vi.fn() }));
vi.mock('../api/client.js', async (original) => ({
  ...(await original()),
  api: { patch: mocks.patch },
}));
const payment = {
  id: '4a9fb270-9222-4e80-bf91-408c00df25a2',
  date: '2026-11-03',
  amountCents: 5500,
  patient: { lastName: 'Patient', firstName: 'Fictif' },
  method: 'cash',
  bankDeposited: false,
  version: 1,
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.patch.mockResolvedValue({ ...payment, bankDeposited: false, version: 3 });
});
const show = (props = {}) =>
  render(
    <NotificationProvider>
      <PaymentDepositControl payment={payment} canUpdate={true} onSaved={vi.fn()} {...props} />
    </NotificationProvider>,
  );
const openConfirmation = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Annuler le dépôt' }));
  return screen.getByRole('dialog', { name: 'Annuler le dépôt de ce paiement ?' });
};
test('fermer la confirmation par le bouton ou Échap conserve le dépôt', () => {
  const onSaved = vi.fn();
  show({ payment: { ...payment, bankDeposited: true }, onSaved });
  const dialog = openConfirmation();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent(openConfirmation(), new Event('cancel', { cancelable: true }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('Déposé')).toBeInTheDocument();
  expect(mocks.patch).not.toHaveBeenCalled();
  expect(onSaved).not.toHaveBeenCalled();
});
test.each(['cash', 'cheque'])(
  'statut %s sans dépôt individuel, annulation jaune avec version',
  async (method) => {
    const onSaved = vi.fn();
    const view = show({ payment: { ...payment, method }, onSaved });
    expect(screen.getByText('À déposer')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(mocks.patch).not.toHaveBeenCalled();
    view.rerender(
      <NotificationProvider>
        <PaymentDepositControl
          payment={{ ...payment, method, bankDeposited: true, version: 2 }}
          canUpdate
          onSaved={onSaved}
        />
      </NotificationProvider>,
    );
    expect(screen.getByText('Déposé')).toBeInTheDocument();
    const dialog = openConfirmation();
    expect(dialog).toHaveTextContent('55 €');
    expect(dialog).toHaveTextContent(method === 'cash' ? 'Espèces' : 'Chèque');
    expect(dialog).toHaveTextContent('03/11/2026');
    expect(dialog).toHaveTextContent('Patient Fictif');
    expect(dialog).toHaveTextContent('À déposer');
    expect(mocks.patch).not.toHaveBeenCalled();
    const confirm = within(dialog).getByRole('button', { name: 'Confirmer' });
    expect(confirm).toHaveClass('btn-outline-warning');
    fireEvent.click(confirm);
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mocks.patch).toHaveBeenCalledWith('/payments/' + payment.id + '/bank-deposit', {
      bankDeposited: false,
      version: 2,
    });
    expect(screen.getByText('Dépôt en banque annulé.').closest('.toast')).toHaveClass(
      'bg-warning-subtle',
    );
  },
);
test.each(['card', 'transfer'])('aucun suivi pour %s', (method) => {
  const { container } = show({ payment: { ...payment, method, bankDeposited: null } });
  expect(container).toBeEmptyDOMElement();
  expect(mocks.patch).not.toHaveBeenCalled();
});
test('lecture seule : statut visible sans commande', () => {
  show({ canUpdate: false });
  expect(screen.getByText('À déposer')).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
test('échec : statut inchangé et message Bootstrap rouge', async () => {
  mocks.patch.mockRejectedValue({
    response: { status: 500, data: { error: { message: 'Dépôt indisponible.' } } },
  });
  const onSaved = vi.fn();
  show({ onSaved, payment: { ...payment, bankDeposited: true, version: 2 } });
  fireEvent.click(within(openConfirmation()).getByRole('button', { name: 'Confirmer' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Dépôt indisponible.');
  expect(screen.getByText('Déposé')).toBeInTheDocument();
  expect(onSaved).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Confirmer' })).toBeEnabled();
});
test.each([404, 409])('erreur %i : fermeture et actualisation demandée', async (status) => {
  mocks.patch.mockRejectedValue({
    response: { status, data: { error: { message: 'Ce paiement a changé.' } } },
  });
  const onSaved = vi.fn();
  show({ onSaved, payment: { ...payment, bankDeposited: true, version: 2 } });
  fireEvent.click(within(openConfirmation()).getByRole('button', { name: 'Confirmer' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Ce paiement a changé.');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(onSaved).toHaveBeenCalledOnce();
});
test('requête en cours : commande désactivée et double clic sans doublon', async () => {
  let resolve;
  mocks.patch.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const onSaved = vi.fn();
  show({ onSaved, payment: { ...payment, bankDeposited: true, version: 2 } });
  const button = screen.getByRole('button', { name: 'Annuler le dépôt' });
  const dialog = openConfirmation();
  const confirm = within(dialog).getByRole('button', { name: 'Confirmer' });
  fireEvent.click(confirm);
  fireEvent.click(confirm);
  expect(confirm).toBeDisabled();
  expect(within(dialog).getByRole('button', { name: 'Annuler' })).toBeDisabled();
  expect(fireEvent(dialog, new Event('cancel', { cancelable: true }))).toBe(false);
  expect(button).toBeDisabled();
  expect(mocks.patch).toHaveBeenCalledOnce();
  await act(async () => resolve({ ...payment, bankDeposited: false, version: 3 }));
  expect(onSaved).toHaveBeenCalledOnce();
  expect(button).toBeEnabled();
});

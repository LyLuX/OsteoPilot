import { render, screen, fireEvent, within, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, vi, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import DashboardPage from './DashboardPage.jsx';
import userEvent from '@testing-library/user-event';
import { NotificationProvider } from '../notifications/Notifications.jsx';
const patient = {
  id: '4a9fb270-9222-4e80-bf91-408c00df25a2',
  lastName: 'Exemple',
  firstName: 'Fictif',
};
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  remove: vi.fn(),
  can: vi.fn(),
}));
vi.mock('../api/client.js', async (original) => ({
  ...(await original()),
  api: { get: mocks.get, post: mocks.post, patch: mocks.patch, delete: mocks.remove },
}));
let records;
let acceptedMethods;
let defaultView;
let tariffs;
beforeEach(() => {
  vi.clearAllMocks();
  records = [];
  tariffs = [
    { id: 'child', label: 'Consultation enfant/nourrisson', amountCents: 4500, version: 1 },
    { id: 'adult', label: 'Consultation adulte', amountCents: 5500, version: 1 },
  ];
  defaultView = 'month';
  acceptedMethods = ['cash', 'card'];
  mocks.can.mockReturnValue(true);
  mocks.get.mockImplementation(async (path, query) => {
    if (path === '/settings/tariffs') return { tariffs: [...tariffs] };
    if (path === '/settings/calendar') return { defaultCalendarView: defaultView };
    if (path === '/payments/summary') {
      const days = new Map();
      for (const record of records) {
        if (record.date < query.from || record.date > query.to) continue;
        const day = days.get(record.date) || {
          date: record.date,
          methods: { cash: 0, card: 0, cheque: 0, transfer: 0 },
          totalCents: 0,
        };
        day.methods[record.method] += record.amountCents;
        day.totalCents += record.amountCents;
        days.set(record.date, day);
      }
      return { days: [...days.values()], acceptedMethods };
    }
    if (path === '/payments/patients')
      return { items: [patient], pagination: { page: 1, total: 1, totalPages: 1 } };
    const filtered = records.filter((record) =>
      query.date
        ? record.date === query.date
        : record.date >= query.from && record.date <= query.to,
    );
    return {
      items: filtered
        .slice((query.page - 1) * query.limit, query.page * query.limit)
        .map((record) => ({ ...record, patient })),
      pagination: {
        page: query.page,
        limit: query.limit,
        total: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / query.limit)),
      },
    };
  });
  mocks.patch.mockImplementation(async (path, values) => {
    const record = records.find((row) => path === '/payments/' + row.id + '/bank-deposit');
    Object.assign(record, { bankDeposited: values.bankDeposited, version: values.version + 1 });
    return { ...record };
  });
  mocks.post.mockImplementation(async (_, values) => {
    const payment = { ...values, id: 'payment-' + records.length };
    records.push(payment);
    return payment;
  });
});
async function show() {
  const view = render(
    <NotificationProvider>
      <MemoryRouter>
        <DashboardPage now={new Date('2026-10-29T12:00:00Z')} />
      </MemoryRouter>
    </NotificationProvider>,
  );
  await screen.findByRole('group', { name: /^Calendrier / });
  return view;
}
async function patientReady(dialog) {
  await waitFor(() =>
    expect(within(dialog).getByRole('combobox', { name: 'Patient *' })).toBeEnabled(),
  );
}
async function choosePatient(dialog) {
  await patientReady(dialog);
  await userEvent.click(within(dialog).getByRole('combobox', { name: 'Patient *' }));
  await userEvent.click(within(dialog).getByRole('option', { name: 'Exemple Fictif' }));
}
async function openPayment() {
  const button = await screen.findByRole('button', { name: 'Ajouter un paiement' });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  return screen.getByRole('dialog', { name: 'Enregistrer un paiement' });
}
vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: () => ({ user: { firstName: 'Fictif' }, can: mocks.can }),
}));
test('jour courant, mois précédent/suivant, aujourd’hui et clavier', async () => {
  await show();
  const today = screen.getByRole('button', { name: 'jeudi 29 octobre 2026' });
  expect(today).toHaveAttribute('aria-current', 'date');
  expect(today).toHaveAttribute('tabindex', '0');
  fireEvent.keyDown(today, { key: 'ArrowRight' });
  expect(screen.getByRole('button', { name: 'vendredi 30 octobre 2026' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Mois suivant' }));
  expect(screen.getByRole('heading', { name: 'novembre 2026', level: 2 })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Aujourd’hui' }));
  expect(screen.getByRole('heading', { name: 'octobre 2026' })).toBeInTheDocument();
  expect(
    within(screen.getByRole('group', { name: 'Calendrier mensuel' })).getAllByRole('button', {
      pressed: true,
    }),
  ).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /rendez-vous/i })).not.toBeInTheDocument();
});

test('chaque jour vide affiche les moyens acceptés à zéro et le total, sélectionne la liste du jour', async () => {
  await show();
  const today = screen.getByRole('button', { name: 'jeudi 29 octobre 2026' });
  await waitFor(() => expect(within(today).getAllByText(/^0\s*€$/)).toHaveLength(3));
  expect(screen.getByText('Aucun paiement enregistré pour ce jour.')).toBeInTheDocument();
  for (const [label, variant] of [
    ['Espèces', 'cash'],
    ['Carte', 'card'],
  ]) {
    const icon = within(today).getByTitle(label);
    expect(icon).toHaveClass('payment-method', 'payment-method--' + variant);
    expect(icon.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(within(icon).getByText(label)).toHaveClass('visually-hidden');
  }
  await userEvent.click(screen.getByRole('button', { name: 'vendredi 30 octobre 2026' }));
  expect(mocks.get).toHaveBeenLastCalledWith('/payments', {
    date: '2026-10-30',
    page: 1,
    limit: 5,
  });
});

test('modale : patient obligatoire, montant en centimes et actualisation calendrier/liste après création', async () => {
  await show();
  const dialog = await openPayment();
  await patientReady(dialog);
  expect(
    within(dialog).queryByRole('searchbox', { name: 'Rechercher un patient' }),
  ).not.toBeInTheDocument();
  expect(mocks.get).toHaveBeenCalledWith('/payments/patients', { page: 1, limit: 100 });
  expect(within(dialog).getByLabelText(/Date du paiement/, { selector: 'input' })).toHaveValue(
    '2026-10-29',
  );
  expect(within(dialog).queryByRole('option', { name: 'Chèque' })).not.toBeInTheDocument();
  await choosePatient(dialog);
  await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Tarif *' }), 'adult');
  await userEvent.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Moyen de paiement *' }),
    'card',
  );
  await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' }));
  expect(mocks.post).toHaveBeenCalledWith(
    '/payments',
    {
      patientId: patient.id,
      date: '2026-10-29',
      method: 'card',
      amountCents: 5500,
      tariffId: 'adult',
    },
    { headers: { 'Idempotency-Key': expect.stringMatching(/^[a-f0-9-]{36}$/) } },
  );
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(
    await within(screen.getByRole('list', { name: 'Paiements du jour' })).findByText(
      'Exemple Fictif',
    ),
  ).toBeInTheDocument();
  const today = screen.getByRole('button', { name: 'jeudi 29 octobre 2026' });
  await waitFor(() => expect(within(today).getAllByText(/^55\s*€$/)).toHaveLength(2));
  expect(screen.getByText('Paiement enregistré.').closest('.toast')).toHaveClass(
    'bg-success-subtle',
  );
});

test('modale : validation Bootstrap et annulation sans création', async () => {
  await show();
  const dialog = await openPayment();
  await patientReady(dialog);
  fireEvent.submit(dialog.querySelector('form'));
  expect(within(dialog).getByRole('combobox', { name: 'Patient *' })).toHaveClass('is-invalid');
  expect(within(dialog).getByRole('combobox', { name: 'Tarif *' })).toHaveClass('is-invalid');
  expect(mocks.post).not.toHaveBeenCalled();
  await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('paiement refusé : formulaire conservé, erreur de champ et reprise avec la même clé', async () => {
  mocks.post.mockRejectedValueOnce({
    response: { data: { error: { message: 'Enregistrement indisponible.' } } },
  });
  await show();
  const dialog = await openPayment();
  await patientReady(dialog);
  await choosePatient(dialog);
  await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Tarif *' }), 'child');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Enregistrement indisponible.');
  expect(within(dialog).getByRole('combobox', { name: 'Tarif *' })).toHaveValue('child');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' }));
  expect(mocks.post.mock.calls[1][2]).toEqual(mocks.post.mock.calls[0][2]);
});

test('droits : configuration minimale seule, sans requêtes de paiements ni montants ni création', async () => {
  mocks.can.mockImplementation((permission) => permission === 'dashboard.read');
  await show();
  expect(screen.queryByRole('button', { name: 'Ajouter un paiement' })).not.toBeInTheDocument();
  expect(
    screen.getByText('Vous ne disposez pas du droit de consulter les paiements.'),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Choisir un jour ou un mois' }));
  const picker = screen.getByRole('region', { name: 'Choisir un jour ou un mois' });
  fireEvent.click(within(picker).getByRole('button', { name: 'Mois précédent' }));
  expect(picker.querySelector('[data-marked]')).toBeNull();
  expect(within(picker).queryByText('Paiement(s) enregistré(s)')).not.toBeInTheDocument();
  expect(mocks.get.mock.calls).toEqual([['/settings/calendar', {}]]);
});

test('moyens désactivés absents des cases et de la légende, historique conservé', async () => {
  acceptedMethods = ['cash'];
  records = [{ id: 'old', date: '2026-10-29', method: 'card', amountCents: 1234 }];
  await show();
  const day = screen.getByRole('button', { name: 'jeudi 29 octobre 2026' });
  await waitFor(() => expect(within(day).getByText('Autres')).toBeInTheDocument());
  expect(within(day).queryByTitle('Carte')).not.toBeInTheDocument();
  expect(
    within(screen.getByLabelText('Légende des moyens de paiement')).queryByTitle('Carte'),
  ).not.toBeInTheDocument();
  expect(within(day).getAllByText(/12,34/)).toHaveLength(2);
  expect(screen.getByText('Total : 12,34 €', { exact: false })).toBeInTheDocument();
});
test('vues semaine et année : périodes, cumuls mensuels et détails du panneau', async () => {
  records = [
    { id: 'a', date: '2026-10-29', method: 'cash', amountCents: 101 },
    { id: 'b', date: '2026-10-30', method: 'card', amountCents: 202 },
    { id: 'c', date: '2026-11-01', method: 'cash', amountCents: 303 },
  ];
  await show();
  expect(screen.queryByRole('button', { name: 'Tout le mois' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Semaine', exact: true }));
  expect(
    screen.getByRole('group', { name: 'Calendrier hebdomadaire' }).querySelectorAll('button'),
  ).toHaveLength(7);
  expect(screen.getByRole('heading', { name: 'Semaine 44 · 2026' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Toute la semaine' })).not.toBeInTheDocument();
  expect(await screen.findByText(/Total : 1,01/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'vendredi 30 octobre 2026' }));
  expect(await screen.findByRole('list', { name: 'Paiements du jour' })).toBeInTheDocument();
  expect(await screen.findByText(/Total : 2,02/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Année', exact: true }));
  const annual = screen.getByRole('group', { name: 'Calendrier annuel' });
  expect(within(annual).getAllByRole('button')).toHaveLength(12);
  await waitFor(() =>
    expect(mocks.get).toHaveBeenCalledWith('/payments/summary', {
      from: '2026-01-01',
      to: '2026-12-31',
    }),
  );
  const october = within(annual).getByRole('button', { name: 'octobre 2026' });
  await waitFor(() => expect(within(october).getByText(/3,03/)).toBeInTheDocument());
  await userEvent.click(october);
  await waitFor(() =>
    expect(mocks.get).toHaveBeenCalledWith('/payments', {
      from: '2026-10-01',
      to: '2026-10-31',
      page: 1,
      limit: 5,
    }),
  );
  expect(screen.queryByRole('button', { name: 'Toute l’année' })).not.toBeInTheDocument();
  expect(await screen.findByRole('list', { name: 'Paiements de la période' })).toBeInTheDocument();
  fireEvent.keyDown(october, { key: 'ArrowRight' });
  expect(within(annual).getByRole('button', { name: 'novembre 2026' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Mois', exact: true }));
  expect(screen.getByRole('group', { name: 'Calendrier mensuel' })).toBeInTheDocument();
  expect(mocks.get).toHaveBeenCalledWith('/payments', {
    from: '2026-11-01',
    to: '2026-11-30',
    page: 1,
    limit: 5,
  });
});

test('changement de vue et de période : retour à la première page, navigation annuelle', async () => {
  records = Array.from({ length: 12 }, (_, i) => ({
    id: 'p' + i,
    date: '2026-10-29',
    method: 'cash',
    amountCents: 100,
  }));
  await show();
  const next = await screen.findByRole('button', { name: 'Suivant', exact: true });
  await waitFor(() => expect(next).toBeEnabled());
  await userEvent.click(next);
  await waitFor(() =>
    expect(mocks.get).toHaveBeenCalledWith('/payments', { date: '2026-10-29', page: 2, limit: 5 }),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Année', exact: true }));
  await waitFor(() =>
    expect(mocks.get).toHaveBeenCalledWith('/payments', {
      from: '2026-10-01',
      to: '2026-10-31',
      page: 1,
      limit: 5,
    }),
  );
  await userEvent.click(screen.getByRole('button', { name: 'Année suivante' }));
  await waitFor(() =>
    expect(mocks.get).toHaveBeenCalledWith('/payments/summary', {
      from: '2027-01-01',
      to: '2027-12-31',
    }),
  );
  expect(screen.getByRole('heading', { name: '2027' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Année précédente' }));
  await waitFor(() =>
    expect(mocks.get).toHaveBeenLastCalledWith('/payments', {
      from: '2026-10-01',
      to: '2026-10-31',
      page: 1,
      limit: 5,
    }),
  );
});
test('aucun moyen accepté : seulement le total à zéro', async () => {
  acceptedMethods = [];
  await show();
  const day = screen.getByRole('button', { name: 'jeudi 29 octobre 2026' });
  await waitFor(() => expect(within(day).getByText(/^0\s*€$/)).toBeInTheDocument());
  expect(day.querySelector('.payment-method')).toBeNull();
});

test('le panneau suit le mois sélectionné au changement de vue sans clic supplémentaire', async () => {
  records = [
    { id: 'a', date: '2026-10-29', method: 'cash', amountCents: 200 },
    { id: 'b', date: '2026-10-30', method: 'cash', amountCents: 500 },
    { id: 'c', date: '2026-11-01', method: 'cash', amountCents: 900 },
  ];
  await show();
  await screen.findByText(/Total : 2\s*€/);
  await userEvent.click(screen.getByRole('button', { name: 'Année', exact: true }));
  expect(await screen.findByText(/Total : 7\s*€/)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'octobre 2026', level: 3 })).toBeInTheDocument();
  expect(screen.queryByText(/Total : 16\s*€/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Semaine', exact: true }));
  expect(await screen.findByText(/Total : 0\s*€/)).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: 'jeudi 1 octobre 2026', level: 3 }),
  ).toBeInTheDocument();
});
const transitions = [
  ['week', 'vendredi 30 octobre 2026'],
  ['month', 'vendredi 30 octobre 2026'],
  ['year', 'novembre 2026'],
];

test.each(transitions)('vue %s : réponse rapide sans écran vide ni fondu', async (view, next) => {
  defaultView = view;
  records = [{ id: 'a', date: '2026-10-29', method: 'cash', amountCents: 700 }];
  const { container } = await show();
  await screen.findByText('Exemple Fictif');
  const panel = container.querySelector('.quiet-panel');
  const previous = panel.textContent;
  let finish;
  mocks.get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  vi.useFakeTimers();
  try {
    fireEvent.click(screen.getByRole('button', { name: next }));
    act(() => vi.advanceTimersByTime(80));
    expect(panel.textContent).toBe(previous);
    expect(panel.querySelector('.payment-placeholder')).toBeNull();
    await act(async () => finish({ items: [], pagination: { total: 0, totalPages: 1, limit: 5 } }));
    expect(within(panel).getByRole('heading', { level: 3 })).toHaveTextContent(next);
    expect(panel).not.toHaveTextContent('Exemple Fictif');
    expect(panel).toHaveTextContent('0 paiement');
    act(() => vi.advanceTimersByTime(250));
    expect(panel).toHaveAttribute('data-fade', 'false');
    expect(panel.querySelector('.payment-placeholder')).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

test.each(transitions)(
  'vue %s : détail stable et indicateurs différés de 200 ms',
  async (view, next) => {
    defaultView = view;
    records = [{ id: 'a', date: '2026-10-29', method: 'cash', amountCents: 700 }];
    const { container } = await show();
    await screen.findByText('Exemple Fictif');
    const detail = container.querySelector('.payment-detail-body');
    const counter = container.querySelector('.payment-count');
    const height = detail.style.getPropertyValue('--detail-height');
    expect(height).toMatch(/^\d+(\.\d+)?px$/);
    expect(counter).toHaveTextContent('1 paiement');
    let finish;
    mocks.get.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    vi.useFakeTimers();
    try {
      const target = screen.getByRole('button', { name: next });
      fireEvent.click(target);
      expect(target).toHaveAttribute('aria-pressed', 'true');
      expect(detail).toHaveAttribute('aria-busy', 'true');
      expect(detail.style.getPropertyValue('--detail-height')).toBe(height);
      act(() => vi.advanceTimersByTime(199));
      expect(detail).toHaveTextContent('Exemple Fictif');
      expect(counter).toHaveTextContent('1 paiement');
      act(() => vi.advanceTimersByTime(1));
      expect(detail).not.toHaveTextContent('Exemple Fictif');
      expect(counter).not.toHaveTextContent('1 paiement');
      expect(within(detail).getByRole('status')).toHaveTextContent('Chargement des paiements');
      expect(counter.querySelector('.payment-placeholder')).toBeInTheDocument();
      await act(async () =>
        finish({ items: [], pagination: { total: 0, totalPages: 1, limit: 5 } }),
      );
      expect(detail.closest('.quiet-panel')).toHaveAttribute('data-fade', 'true');
      expect(detail).toHaveAttribute('aria-busy', 'false');
      expect(detail).toHaveTextContent('Aucun paiement enregistré');
      expect(counter).toHaveTextContent('0 paiement');
      expect(container.querySelector('.payment-placeholder')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  },
);

test('après un échec du détail, Réessayer réaffiche uniquement la journée choisie', async () => {
  records = [{ id: 'a', date: '2026-10-29', method: 'cash', amountCents: 700 }];
  const { container } = await show();
  await screen.findByText('Exemple Fictif');
  mocks.get.mockRejectedValueOnce(new Error('Indisponible'));
  fireEvent.click(screen.getByRole('button', { name: 'vendredi 30 octobre 2026' }));
  const retry = await screen.findByRole('button', { name: 'Réessayer' });
  expect(screen.queryByText('Exemple Fictif')).not.toBeInTheDocument();
  expect(container.querySelector('.payment-placeholder')).toBeNull();
  fireEvent.click(retry);
  expect(await screen.findByText('0 paiement')).toBeInTheDocument();
  expect(screen.getByText('Aucun paiement enregistré pour ce jour.')).toBeInTheDocument();
});

test('chargement lent : aucun ancien total/liste, réponses dépassées ignorées', async () => {
  records = [{ id: 'a', date: '2026-10-29', method: 'cash', amountCents: 700 }];
  const normalGet = mocks.get.getMockImplementation();
  let resolveSummary, resolveList;
  mocks.get.mockImplementation((path, query) => {
    if (path === '/payments/summary' && query.from === '2027-01-01')
      return new Promise((resolve) => {
        resolveSummary = resolve;
      });
    if (path === '/payments' && query.from === '2027-10-01')
      return new Promise((resolve) => {
        resolveList = resolve;
      });
    return normalGet(path, query);
  });
  await show();
  await screen.findByText(/Total : 7\s*€/);
  await userEvent.click(screen.getByRole('button', { name: 'Année', exact: true }));
  await screen.findByRole('list', { name: 'Paiements de la période' });
  await userEvent.click(screen.getByRole('button', { name: 'Année suivante' }));
  const panel = (await screen.findByRole('heading', { name: 'octobre 2027', level: 3 })).closest(
    '.quiet-panel',
  );
  expect(within(panel).getByText('Total : …')).toBeInTheDocument();
  expect(within(panel).queryByRole('list')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Année précédente' }));
  await within(panel).findByText(/Total : 7\s*€/);
  await act(async () => {
    resolveSummary({
      acceptedMethods: ['cash'],
      days: [
        {
          date: '2027-10-29',
          methods: { cash: 9900, card: 0, cheque: 0, transfer: 0 },
          totalCents: 9900,
        },
      ],
    });
    resolveList({
      items: [
        {
          id: 'obsolete',
          date: '2027-10-29',
          method: 'cash',
          amountCents: 9900,
          patient: { lastName: 'Dépassé', firstName: 'Ancien' },
        },
      ],
      pagination: { page: 1, limit: 5, total: 1, totalPages: 1 },
    });
  });
  expect(within(panel).getByText(/Total : 7\s*€/)).toBeInTheDocument();
  expect(within(panel).queryByText('Dépassé Ancien')).not.toBeInTheDocument();
});

test.each([false, true])(
  'panneau : badge de dépôt %s à côté du moyen, sans commande',
  async (bankDeposited) => {
    records = [
      {
        id: 'cash-payment',
        date: '2026-10-29',
        method: 'cash',
        amountCents: 700,
        bankDeposited,
        version: 1,
      },
    ];
    await show();
    const list = await screen.findByRole('list', { name: 'Paiements du jour' });
    const badge = within(list).getByText(bankDeposited ? 'Déposé' : 'À déposer');
    const line = badge.parentElement;
    expect(line.tagName).toBe('DIV');
    expect(line).toHaveClass('payment-method-line');
    expect([...line.children].map((child) => child.tagName)).toEqual(['SPAN', 'SPAN']);
    expect(line.firstElementChild).toHaveTextContent('Espèces');
    expect(line.lastElementChild).toBe(badge);
    expect(within(list).queryByRole('button', { name: 'Déposer' })).not.toBeInTheDocument();
    expect(
      within(list).queryByRole('button', { name: 'Annuler le dépôt' }),
    ).not.toBeInTheDocument();
    expect(mocks.patch).not.toHaveBeenCalled();
  },
);

test.each([
  ['week', 'Calendrier hebdomadaire', '2026-10-26', '2026-11-01'],
  ['year', 'Calendrier annuel', '2026-01-01', '2026-12-31'],
])('vue configurée %s appliquée avant toute requête de période', async (value, name, from, to) => {
  defaultView = value;
  await show();
  expect(screen.getByRole('group', { name })).toBeInTheDocument();
  await waitFor(() => expect(mocks.get).toHaveBeenCalledWith('/payments/summary', { from, to }));
  expect(
    mocks.get.mock.calls.filter(([path]) => path === '/payments/summary').map(([, query]) => query),
  ).toEqual([{ from, to }]);
  expect(
    screen.getByRole('button', { name: value === 'year' ? 'Année' : 'Semaine', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  if (value === 'year')
    expect(mocks.get).toHaveBeenCalledWith('/payments', {
      from: '2026-10-01',
      to: '2026-10-31',
      page: 1,
      limit: 5,
    });
});
test('configuration lente puis erreur : aucun calendrier provisoire, reprise possible', async () => {
  const normalGet = mocks.get.getMockImplementation();
  let reject;
  mocks.get.mockImplementationOnce(
    () =>
      new Promise((_, failed) => {
        reject = failed;
      }),
  );
  render(
    <MemoryRouter>
      <DashboardPage now={new Date('2026-10-29T12:00:00Z')} />
    </MemoryRouter>,
  );
  expect(screen.queryByRole('group', { name: /^Calendrier / })).not.toBeInTheDocument();
  expect(mocks.get.mock.calls).toEqual([['/settings/calendar', {}]]);
  await act(async () =>
    reject({ response: { data: { error: { message: 'Configuration indisponible.' } } } }),
  );
  expect(screen.getByText('Le chargement a échoué.')).toBeInTheDocument();
  expect(screen.queryByRole('group', { name: /^Calendrier / })).not.toBeInTheDocument();
  mocks.get.mockImplementation(normalGet);
  await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
  expect(await screen.findByRole('group', { name: 'Calendrier mensuel' })).toBeInTheDocument();
});

test('dashboard : suppression déplacée vers la page Déposer même avec le droit', async () => {
  records = [
    { id: 'payment-read', date: '2026-10-29', method: 'card', amountCents: 7500, version: 1 },
  ];
  await show();
  await screen.findByText('Exemple Fictif');
  expect(screen.queryByRole('button', { name: /Supprimer le paiement/ })).not.toBeInTheDocument();
  expect(mocks.remove).not.toHaveBeenCalled();
});

test('dashboard sans permission de suppression : aucune commande rouge de paiement', async () => {
  records = [
    { id: 'payment-read', date: '2026-10-29', method: 'card', amountCents: 7500, version: 1 },
  ];
  mocks.can.mockImplementation((permission) => permission !== 'payments.delete');
  await show();
  await screen.findByText('Exemple Fictif');
  expect(screen.queryByRole('button', { name: /Supprimer le paiement/ })).not.toBeInTheDocument();
});

test('date future : bouton du dashboard inactif, retour au jour courant autorisé', async () => {
  await show();
  const create = await screen.findByRole('button', { name: 'Ajouter un paiement' });
  await waitFor(() => expect(create).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'vendredi 30 octobre 2026' }));
  expect(create).toBeDisabled();
  fireEvent.click(create);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Aujourd’hui' }));
  await waitFor(() => expect(create).toBeEnabled());
});

test('modale : date limitée à aujourd’hui, validation Bootstrap et enregistrement désactivé dans le futur', async () => {
  await show();
  const dialog = await openPayment();
  await patientReady(dialog);
  const date = within(dialog).getByLabelText(/Date du paiement/, { selector: 'input' });
  const save = within(dialog).getByRole('button', { name: 'Enregistrer le paiement' });
  expect(date).toHaveAttribute('max', '2026-10-29');
  await choosePatient(dialog);
  fireEvent.change(within(dialog).getByRole('combobox', { name: 'Tarif *' }), {
    target: { value: 'child' },
  });
  fireEvent.change(date, { target: { value: '2026-10-30' } });
  expect(save).toBeDisabled();
  expect(date).toHaveClass('is-invalid');
  expect(date).toHaveAttribute('aria-invalid', 'true');
  expect(
    within(dialog).getByText('La date du paiement ne peut pas être postérieure à aujourd’hui.'),
  ).toBeInTheDocument();
  fireEvent.submit(dialog.querySelector('form'));
  expect(mocks.post).not.toHaveBeenCalled();
  fireEvent.change(date, { target: { value: '2026-10-29' } });
  expect(save).toBeEnabled();
  fireEvent.change(date, { target: { value: '2026-10-28' } });
  expect(save).toBeEnabled();
});

test('tarif obligatoire : liste des consultations, sans saisie libre et bouton désactivé sans choix', async () => {
  await show();
  const dialog = await openPayment();
  await within(dialog).findByRole('option', { name: /Consultation enfant.*45/ });
  expect(
    within(dialog).getByRole('option', { name: /Consultation adulte.*55/ }),
  ).toBeInTheDocument();
  expect(within(dialog).queryByLabelText(/Montant en euros/)).not.toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' })).toBeDisabled();
});

test('tarif modifié pendant la saisie : rechargement, choix explicite et nouveau montant', async () => {
  await show();
  const dialog = await openPayment();
  await patientReady(dialog);
  await choosePatient(dialog);
  await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Tarif *' }), 'adult');
  tariffs = tariffs.map((tariff) =>
    tariff.id === 'adult' ? { ...tariff, amountCents: 6000, version: 2 } : tariff,
  );
  mocks.post.mockRejectedValueOnce({
    response: {
      status: 409,
      data: {
        error: {
          message: 'Le tarif a changé.',
          details: [{ field: 'tariffId', message: 'Sélectionnez à nouveau le tarif.' }],
        },
      },
    },
  });
  await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' }));
  await within(dialog).findByRole('option', { name: /Consultation adulte.*60/ });
  expect(within(dialog).getByRole('combobox', { name: 'Tarif *' })).toHaveValue('');
  expect(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' })).toBeDisabled();
  await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'Tarif *' }), 'adult');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' }));
  expect(mocks.post.mock.calls[1][1]).toMatchObject({ tariffId: 'adult', amountCents: 6000 });
});

test('catalogue indisponible ou vide : enregistrement impossible', async () => {
  tariffs = [];
  await show();
  const dialog = await openPayment();
  await within(dialog).findByText('Aucun tarif configuré. Ajoutez un tarif dans le paramétrage.');
  expect(within(dialog).getByRole('button', { name: 'Enregistrer le paiement' })).toBeDisabled();
});

test('mobile : semaine compacte, passage au mois et retour à la semaine au clavier', async () => {
  vi.stubGlobal('matchMedia', (query) => ({ matches: query.includes('max-width') }));
  try {
    records = [
      { id: 'a', date: '2026-10-29', method: 'cash', amountCents: 5500 },
      { id: 'b', date: '2026-10-29', method: 'card', amountCents: 4500 },
    ];
    await show();
    const week = screen.getByRole('group', { name: 'Calendrier hebdomadaire' });
    expect(within(week).getAllByRole('button')).toHaveLength(7);
    const day = within(week).getByRole('button', { name: 'jeudi 29 octobre 2026' });
    expect(screen.getByRole('switch')).not.toBeChecked();
    expect(await within(day).findByText('100 €')).toBeVisible();
    fireEvent.keyDown(day, { key: 'ArrowDown' });
    expect(await screen.findByRole('button', { name: 'jeudi 5 novembre 2026' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(screen.getByRole('checkbox', { name: /Options du calendrier/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Mois' }));
    expect(screen.getByRole('group', { name: 'Calendrier mensuel' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Semaine' }));
    expect(screen.getByRole('group', { name: 'Calendrier hebdomadaire' })).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
  }
});

test.each(['week', 'month'])(
  'sélecteur en vue %s : repères du mois entier et navigation sans changer le panneau',
  async (mode) => {
    defaultView = mode;
    records = [
      { id: 'a', date: '2026-10-29', method: 'card', amountCents: 5500 },
      { id: 'b', date: '2026-10-02', method: 'cheque', amountCents: 4500 },
      { id: 'c', date: '2026-09-10', method: 'cash', amountCents: 5500 },
    ];
    await show();
    const name = 'Choisir un jour ou un mois';
    const summaries = () => mocks.get.mock.calls.filter(([path]) => path === '/payments/summary');
    expect(summaries()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name }));
    const picker = within(screen.getByRole('region', { name }));
    const selected = picker.getByRole('button', { name: 'jeudi 29 octobre 2026' });
    expect(selected).toHaveAttribute('aria-pressed', 'true');
    expect(picker.getByText('Paiement(s) enregistré(s)')).toBeVisible();
    expect(selected).toHaveAccessibleDescription('Paiement(s) enregistré(s)');
    const early = picker.getByRole('button', { name: 'vendredi 2 octobre 2026' });
    await waitFor(() => expect(early).toHaveAttribute('data-marked'));
    expect(picker.getByRole('button', { name: 'jeudi 1 octobre 2026' })).not.toHaveAttribute(
      'data-marked',
    );
    expect(summaries()).toHaveLength(mode === 'month' ? 1 : 2);
    await userEvent.click(picker.getByRole('button', { name: 'Mois précédent' }));
    expect(summaries().at(-1)[1]).toEqual({ from: '2026-09-01', to: '2026-09-30' });
    expect(
      picker.getByRole('button', { name: 'jeudi 10 septembre 2026' }),
    ).toHaveAccessibleDescription('Paiement(s) enregistré(s)');
    expect(picker.getByRole('button', { name: 'mardi 29 septembre 2026' })).not.toHaveAttribute(
      'data-marked',
    );
    expect(mocks.get.mock.calls.filter(([path]) => path === '/payments')).toHaveLength(1);
  },
);

test.each(['week', 'month'])(
  'accès direct en vue %s : jour précis puis mois, sans quitter la vue',
  async (mode) => {
    defaultView = mode;
    await show();
    const user = userEvent.setup();
    const name = 'Choisir un jour ou un mois';
    const trigger = screen.getByRole('button', { name });
    const picker = () => within(screen.getByRole('region', { name }));
    await user.click(trigger);
    await user.selectOptions(picker().getByRole('combobox', { name: 'Année' }), '2024');
    await user.selectOptions(picker().getByRole('combobox', { name: 'Mois' }), '1');
    await user.click(picker().getByRole('button', { name: 'jeudi 29 février 2024' }));
    expect(trigger).toHaveFocus();
    expect(mocks.get).toHaveBeenCalledWith('/payments', { date: '2024-02-29', page: 1, limit: 5 });
    await user.click(trigger);
    await user.selectOptions(picker().getByRole('combobox', { name: 'Mois' }), '11');
    await user.click(picker().getByRole('button', { name: 'Afficher ce mois' }));
    expect(
      screen.getByRole('button', { name: mode === 'week' ? 'Semaine' : 'Mois' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'dimanche 1 décembre 2024' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(mocks.get).toHaveBeenCalledWith('/payments', { date: '2024-12-01', page: 1, limit: 5 });
    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('region', { name })).not.toBeInTheDocument();
  },
);

test('le repère du jour reste visible quand la légende des paiements est masquée', async () => {
  await show();
  const style = document.createElement('style');
  style.textContent = readFileSync(import.meta.dirname + '/../styles/app.css', 'utf8');
  document.head.append(style);
  try {
    const foot = within(document.querySelector('.calendar-foot'));
    const today = foot.getByText('Aujourd’hui');
    const legend = foot.getByLabelText('Légende des moyens de paiement');
    const toggle = screen.getByRole('switch', { name: 'Détail par moyen de paiement' });
    expect(today).toBeVisible();
    expect(legend).not.toBeVisible();
    fireEvent.click(toggle);
    expect(today).toBeVisible();
    expect(legend).toBeVisible();
    fireEvent.click(toggle);
    expect(today).toBeVisible();
    expect(legend).not.toBeVisible();
  } finally {
    style.remove();
  }
});

test.each([true, false])('titre du tableau de bord avec payments.read = %s', async (canRead) => {
  mocks.can.mockImplementation(
    (permission) => permission === 'dashboard.read' || (canRead && permission === 'payments.read'),
  );
  await show();
  expect(screen.getByRole('heading', { level: 1, name: 'Tableau de bord' })).toBeVisible();
});

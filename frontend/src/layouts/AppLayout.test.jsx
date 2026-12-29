import { render, screen, fireEvent, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { PageTitle } from '../components/shared.jsx';
import { vi, test, expect } from 'vitest';
import AppLayout from './AppLayout.jsx';
import { NotificationProvider } from '../notifications/Notifications.jsx';
import metadata from '../../package.json';
vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: { firstName: 'Compte', lastName: 'Fictif' },
    can: (p) => p === 'dashboard.read',
    logout: vi.fn(),
  }),
}));
test('navigation filtre les droits ; menu mobile accessible', async () => {
  render(
    <MemoryRouter>
      <AppLayout />
    </MemoryRouter>,
  );
  expect(
    within(screen.getByRole('navigation', { name: 'Navigation principale' })).getByRole('link', {
      name: 'Tableau de bord',
    }),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole('navigation', { name: 'Accès rapide' })).getByRole('link', {
      name: 'Tableau de bord',
    }),
  ).toHaveAttribute('href', '/dashboard');
  expect(screen.queryByRole('link', { name: 'Patientèle' })).not.toBeInTheDocument();
  const menu = screen.getByRole('button', { name: /Menu/ });
  expect(screen.getByRole('navigation', { name: 'Accès rapide' }).firstElementChild).toBe(menu);
  menu.click();
  expect(await screen.findByRole('dialog', { name: 'Navigation principale' })).toBeInTheDocument();
});

test('version sous Déconnexion sur mobile et en pied de page sur ordinateur', () => {
  render(
    <MemoryRouter>
      <AppLayout />
    </MemoryRouter>,
  );
  const version = `OstéoPilot · v${metadata.version}`;
  const footer = screen.getByRole('contentinfo');
  expect(footer).toHaveClass('d-none', 'd-lg-block');
  expect(footer).toHaveTextContent(version);
  fireEvent.click(screen.getByTitle('Mon compte et déconnexion'));
  const logout = screen.getByRole('button', { name: 'Déconnexion' });
  expect(logout.nextElementSibling).toHaveClass('d-lg-none');
  expect(logout.nextElementSibling).toHaveTextContent(version);
});

test('un clic hors du menu du compte le ferme sans bloquer la cible', async () => {
  render(
    <MemoryRouter>
      <AppLayout />
    </MemoryRouter>,
  );
  const summary = screen.getByTitle('Mon compte et déconnexion');
  const account = summary.closest('details');
  const chevron = summary.querySelector('.nav-chevron');
  expect(chevron).not.toHaveClass('d-none');
  expect(chevron).toHaveAttribute('aria-hidden', 'true');
  fireEvent.click(chevron);
  expect(account.open).toBe(true);
  fireEvent.click(screen.getByRole('main'));
  expect(account.open).toBe(false);
  fireEvent.click(summary);
  expect(account.open).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  expect(account.open).toBe(false);
  expect(await screen.findByRole('dialog')).toBeInTheDocument();
});

test('le menu du compte se ferme avec Échap ou quand le focus en sort', () => {
  render(
    <MemoryRouter>
      <AppLayout />
    </MemoryRouter>,
  );
  const summary = screen.getByTitle('Mon compte et déconnexion');
  const account = summary.closest('details');
  summary.focus();
  fireEvent.click(summary);
  const logout = within(account).getByRole('button', { name: 'Déconnexion' });
  logout.focus();
  expect(account.open).toBe(true);
  fireEvent.keyDown(logout, { key: 'Escape' });
  expect(account.open).toBe(false);
  expect(summary).toHaveFocus();
  fireEvent.click(summary);
  logout.focus();
  screen.getByRole('main').focus();
  expect(account.open).toBe(false);
});

test('déconnexion réussie : bouton et notification rouges sans titre d’état', async () => {
  render(
    <NotificationProvider>
      <MemoryRouter>
        <AppLayout />
      </MemoryRouter>
    </NotificationProvider>,
  );
  fireEvent.click(screen.getByTitle('Mon compte et déconnexion'));
  const button = screen.getByRole('button', { name: 'Déconnexion' });
  expect(button).toHaveClass('btn-outline-danger');
  fireEvent.click(button);
  const toast = await screen.findByRole('alert');
  expect(toast).toHaveTextContent('Vous êtes déconnecté.');
  expect(toast).toHaveClass('bg-danger-subtle');
  expect(screen.queryByText('Erreur')).not.toBeInTheDocument();
});

test('libellé de page dans la topbar, date de Paris et synchronisation lors de la navigation', async () => {
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<AppLayout now={new Date('2026-10-30T23:30:00Z')} />}>
          <Route
            path="/dashboard"
            element={
              <>
                <PageTitle eyebrow="Votre espace au quotidien" />
                <Link to="/administration/settings">Ouvrir le paramétrage</Link>
              </>
            }
          />
          <Route
            path="/administration/settings"
            element={<PageTitle eyebrow="Administration" title="Paramétrage" />}
          />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  const topbar = document.querySelector('.topbar-label');
  expect(topbar).toHaveTextContent('Votre espace au quotidien · samedi 31 octobre 2026');
  expect(topbar.querySelector('time')).toHaveTextContent('samedi 31 octobre 2026');
  expect(topbar.querySelector('.topbar-separator')).toHaveAttribute('aria-hidden', 'true');
  const main = screen.getByRole('main');
  expect(main.querySelector('.eyebrow')).toBeNull();
  expect(main.querySelector('.page-heading')).toBeNull();
  fireEvent.click(screen.getByRole('link', { name: 'Ouvrir le paramétrage' }));
  expect(await within(main).findByRole('heading', { name: 'Paramétrage' })).toBeInTheDocument();
  expect(topbar).toHaveTextContent('Administration · samedi 31 octobre 2026');
  expect(topbar).not.toHaveTextContent('Votre espace au quotidien');
  expect(main.querySelector('.eyebrow')).toBeNull();
});

test('les sections dépliées restent ouvertes au clic interne et se ferment au clic extérieur', () => {
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route
            index
            element={
              <details>
                <summary>Références</summary>
                <span>Identifiant</span>
              </details>
            }
          />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  const summary = screen.getByText('Références');
  fireEvent.click(summary);
  fireEvent.click(screen.getByText('Identifiant'));
  expect(summary.closest('details').open).toBe(true);
  fireEvent.click(screen.getByTitle('Mon compte et déconnexion'));
  expect(summary.closest('details').open).toBe(false);
});

test('un clic sur le fond du menu mobile le ferme et rend le focus', () => {
  render(
    <MemoryRouter>
      <AppLayout />
    </MemoryRouter>,
  );
  const menu = screen.getByRole('button', { name: 'Menu' });
  fireEvent.click(menu);
  const dialog = screen.getByRole('dialog');
  vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    right: 290,
    top: 0,
    bottom: 600,
  });
  fireEvent.click(dialog, { clientX: 20, clientY: 400 });
  expect(dialog.open).toBe(true);
  fireEvent.click(dialog, { clientX: 310, clientY: 400 });
  expect(dialog.open).toBe(false);
  expect(menu).toHaveFocus();
});

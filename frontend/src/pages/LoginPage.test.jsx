import { NotificationProvider } from '../notifications/Notifications.jsx';
import { render as renderComponent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { vi, test, expect } from 'vitest';
import LoginPage from './LoginPage.jsx';
const login = vi.fn();
vi.mock('../auth/AuthContext.jsx', () => ({ useAuth: () => ({ user: null, login, notice: '' }) }));
test('connexion avec labels et erreurs françaises', async () => {
  login.mockRejectedValue({
    response: { data: { error: { message: 'Adresse email ou mot de passe incorrect.' } } },
  });
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
  await userEvent.type(screen.getByLabelText(/Adresse email/), 'test@example.invalid');
  await userEvent.type(screen.getByLabelText(/Mot de passe/), 'test-password');
  await userEvent.click(screen.getByRole('button', { name: /Se connecter/ }));
  expect(login).toHaveBeenCalledWith('test@example.invalid', 'test-password');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Adresse email ou mot de passe incorrect.',
  );
});

test('œil accessible : afficher et masquer sans perdre la saisie ni soumettre', async () => {
  login.mockClear();
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
  const input = screen.getByLabelText(/^Mot de passe/);
  await user.type(input, 'Phrase de test');
  expect(input).toHaveAttribute('type', 'password');
  const show = screen.getByRole('button', { name: 'Afficher le mot de passe' });
  expect(show).toHaveAttribute('aria-pressed', 'false');
  await user.click(show);
  expect(input).toHaveAttribute('type', 'text');
  const hide = screen.getByRole('button', { name: 'Masquer le mot de passe' });
  expect(hide).toHaveAttribute('aria-pressed', 'true');
  hide.focus();
  await user.keyboard(' ');
  expect(input).toHaveAttribute('type', 'password');
  expect(input).toHaveValue('Phrase de test');
  expect(login).not.toHaveBeenCalled();
});

function render(ui) {
  return renderComponent(<NotificationProvider>{ui}</NotificationProvider>);
}

test('connexion réussie : bouton et notification verts', async () => {
  login.mockResolvedValue(undefined);
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
  const button = screen.getByRole('button', { name: /Se connecter/ });
  expect(button).toHaveClass('btn-outline-success');
  await userEvent.type(screen.getByLabelText(/Adresse email/), 'test@example.invalid');
  await userEvent.type(screen.getByLabelText(/Mot de passe/), 'test-password');
  await userEvent.click(button);
  expect(await screen.findByRole('status')).toHaveClass('bg-success-subtle');
  expect(screen.getByRole('status')).toHaveTextContent('Connexion réussie.');
});

test('la connexion utilise uniquement la couleur de l’onglet sans consulter les comptes', () => {
  const key = 'osteopilot.loginTheme';
  const page = (
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
  const root = document.documentElement;
  sessionStorage.setItem(key, 'dark');
  const read = vi.spyOn(Storage.prototype, 'getItem');
  try {
    const view = render(page);
    expect(root).toHaveAttribute('data-bs-theme', 'dark');
    expect(read.mock.instances.every((storage) => storage === sessionStorage)).toBe(true);
    expect(read.mock.calls.every(([name]) => name === key)).toBe(true);
    view.unmount();
    expect(root).not.toHaveAttribute('data-bs-theme');
    sessionStorage.setItem(key, 'invalide');
    render(page);
    expect(root).not.toHaveAttribute('data-bs-theme');
  } finally {
    read.mockRestore();
    sessionStorage.removeItem(key);
  }
});

test('la connexion reste disponible avec le stockage bloqué', () => {
  const read = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Stockage bloqué');
  });
  try {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );
    expect(document.documentElement).not.toHaveAttribute('data-bs-theme');
    expect(screen.getByRole('button', { name: /Se connecter/ })).toBeEnabled();
  } finally {
    read.mockRestore();
  }
});

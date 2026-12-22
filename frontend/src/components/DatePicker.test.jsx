import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import BootstrapForm from './BootstrapForm.jsx';
import { Field } from './shared.jsx';
import { NotificationProvider } from '../notifications/Notifications.jsx';
import calendarPosition from './calendar-position.js';

function Form({ onSubmit = vi.fn(), ...props }) {
  const [date, setDate] = useState('2024-02-12');
  return (
    <NotificationProvider>
      <BootstrapForm onSubmit={onSubmit}>
        <Field
          label="Date"
          type="date"
          name="date"
          value={date}
          onChange={(_, value) => setDate(value)}
          {...props}
        />
        <button>Enregistrer</button>
      </BootstrapForm>
    </NotificationProvider>
  );
}

test('calendrier commun : sélection bissextile, effacement, saisie et focus', async () => {
  render(<Form />);
  await userEvent.click(screen.getByRole('button', { name: 'Calendrier : Date' }));
  await userEvent.click(screen.getByRole('button', { name: 'jeudi 29 février 2024' }));
  expect(screen.getByLabelText('Date')).toHaveValue('2024-02-29');
  expect(screen.getByRole('button', { name: 'Calendrier : Date' })).toHaveFocus();
  await userEvent.click(screen.getByRole('button', { name: 'Calendrier : Date' }));
  await userEvent.click(screen.getByRole('button', { name: 'Effacer' }));
  expect(screen.getByLabelText('Date')).toHaveValue('');
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2024-03-01' } });
  expect(screen.getByLabelText('Date')).toHaveValue('2024-03-01');
});

test('bornes, champ requis et validation Bootstrap sont conservés', async () => {
  const submit = vi.fn();
  render(<Form required min="2024-02-10" max="2024-02-20" onSubmit={submit} />);
  await userEvent.click(screen.getByRole('button', { name: 'Calendrier : Date' }));
  expect(screen.getByRole('button', { name: 'vendredi 9 février 2024' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'mercredi 21 février 2024' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Effacer' })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
  fireEvent.change(screen.getByLabelText('Date *'), { target: { value: '2024-02-21' } });
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Date *')).toHaveAttribute('aria-invalid', 'true');
});

test('navigation clavier à travers un changement de mois et Échap sans fermer la modale parente', async () => {
  const parent = vi.fn();
  render(
    <div onKeyDown={parent}>
      <Form />
    </div>,
  );
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2024-02-29' } });
  await userEvent.click(screen.getByRole('button', { name: 'Calendrier : Date' }));
  screen.getByRole('button', { name: 'jeudi 29 février 2024' }).focus();
  await userEvent.keyboard('{ArrowRight}');
  const day = await screen.findByRole('button', { name: 'vendredi 1 mars 2024' });
  await new Promise((resolve) => requestAnimationFrame(resolve));
  expect(day).toHaveFocus();
  parent.mockClear();
  await userEvent.keyboard('{Escape}');
  expect(parent).not.toHaveBeenCalled();
  expect(screen.queryByRole('region')).not.toBeInTheDocument();
});

test('le calendrier tient dans une fenêtre de 320 px et au-dessus du clavier virtuel', () => {
  const position = calendarPosition(
    { left: 250, top: 450, bottom: 494 },
    { width: 384, height: 460 },
    { width: 320, height: 500 },
  );
  expect(position.left).toBeGreaterThanOrEqual(8);
  expect(position.left + position.width).toBeLessThanOrEqual(312);
  expect(position.top).toBeGreaterThanOrEqual(8);
  expect(position.top + Math.min(460, position.maxHeight)).toBeLessThanOrEqual(492);
});

test('un clic extérieur sans changement de focus referme le menu', async () => {
  render(<Form />);
  const control = screen.getByRole('button', { name: 'Calendrier : Date' });
  await userEvent.click(control);
  expect(control).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(document.body);
  expect(control).toHaveAttribute('aria-expanded', 'false');
});

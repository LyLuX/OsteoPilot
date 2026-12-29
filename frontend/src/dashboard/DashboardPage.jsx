// @ts-check
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  PageTitle,
  Panel,
  Pagination,
  usePagination,
  ResourceState,
  useResource,
} from '../components/shared.jsx';
import DatePicker from '../components/DatePicker.jsx';
import CalendarChevron from '../components/CalendarChevron.jsx';
import PaymentModal from '../payments/PaymentModal.jsx';
import PaymentDepositBadge from '../payments/PaymentDepositBadge.jsx';
import PaymentMethodIcon from '../payments/PaymentMethodIcon.jsx';
import { paymentMethods, formatMoney } from '../payments/money.js';
import {
  dateKey,
  todayInParis,
  moveDays,
  isoWeek,
  calendarPeriod,
  aggregatePayments,
} from './calendar.js';

const label = (d) =>
  d.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
const monthLabel = (d) => d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const viewNames = { week: 'Semaine', month: 'Mois', year: 'Année' };

function usePaymentMarkers(canRead, period, summary) {
  const [month, setMonth] = useState(null);
  const covered = month && dateKey(period.from) <= month.from && dateKey(period.to) >= month.to;
  const extra = useResource('/payments/summary', month ?? {}, canRead && !!month && !covered);
  if (!canRead) return undefined;
  // Les jours déjà visibles restent repérés pendant le chargement du mois complet.
  const source = !covered && extra.current && extra.data && !extra.error ? extra : summary;
  const days = source.current && !source.error ? source.data?.days : [];
  return {
    onMonthChange: setMonth,
    dates: new Set(days?.map((day) => day.date)),
    label: 'Paiement(s) enregistré(s)',
  };
}

function PaymentTotals({ totals, methods, available, id }) {
  const historical =
    totals.totalCents - methods.reduce((sum, method) => sum + totals.methods[method.code], 0);
  return (
    <span
      className={'calendar-day-payments' + (available && !totals.totalCents ? ' empty-day' : '')}
      id={id}
    >
      {methods.map((method) => (
        <span className="calendar-payment-line" key={method.code}>
          <PaymentMethodIcon method={method.code} />
          <span>{available ? formatMoney(totals.methods[method.code]) : '…'}</span>
        </span>
      ))}
      {available && historical > 0 && (
        <span
          className="calendar-payment-line"
          title="Paiements enregistrés avec des moyens désormais désactivés"
        >
          <span>Autres</span>
          <span>{formatMoney(historical)}</span>
        </span>
      )}
      <span className="calendar-payment-total">
        <span className="visually-hidden">Total</span>
        <span>{available ? formatMoney(totals.totalCents) : '…'}</span>
      </span>
    </span>
  );
}
function usePaymentPanel({ pending, date, singleDay, total, data }) {
  const [previous, setPrevious] = useState(null);
  const [phase, setPhase] = useState('ready');
  // Garder ensemble la date, le total et les lignes du dernier résultat complet.
  useLayoutEffect(() => {
    if (!pending) setPrevious(data ? { date, singleDay, total, data } : null);
  }, [pending, date, singleDay, total, data]);
  useLayoutEffect(() => {
    if (!pending) {
      setPhase((current) => (current === 'slow' ? 'fade' : 'ready'));
      return;
    }
    setPhase('waiting');
    const timer = setTimeout(() => setPhase('slow'), 200);
    return () => clearTimeout(timer);
  }, [pending]);
  const hold = pending && phase !== 'slow' && previous !== null;
  return {
    ...(hold ? previous : { date, singleDay, total, data }),
    slow: pending && phase === 'slow',
    fade: !pending && phase === 'fade',
  };
}

function PaymentPlaceholder({ rows = 0 }) {
  if (!rows) return <span className="payment-placeholder" aria-hidden="true" />;
  return (
    <div className="payment-placeholder-list" role="status">
      <span className="visually-hidden">Chargement des paiements…</span>
      {Array.from({ length: rows }, (_, index) => (
        <div className="payment-placeholder-row" key={index} aria-hidden="true">
          <span className="payment-placeholder" />
          <span className="payment-placeholder" />
        </div>
      ))}
    </div>
  );
}

function PaymentDetailBody({ resource, pending, slow, children }) {
  const body = useRef(null);
  useLayoutEffect(() => {
    if (pending || resource.error) return;
    const node = body.current;
    const measure = () =>
      node.style.setProperty('--detail-height', node.getBoundingClientRect().height + 'px');
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [pending, resource.error]);
  return (
    <div className="payment-detail-body" ref={body} aria-busy={pending}>
      {slow ? (
        <PaymentPlaceholder rows={resource.data?.items.length || 1} />
      ) : resource.error ? (
        <ResourceState resource={resource} />
      ) : (
        <div className="payment-result">{children}</div>
      )}
    </div>
  );
}

export default function DashboardPage(props) {
  const settings = useResource('/settings/calendar');
  if (settings.loading || settings.error || !settings.data)
    return (
      <>
        <PageTitle eyebrow="Votre espace au quotidien" />
        <ResourceState resource={settings} />
      </>
    );
  return <DashboardCalendar {...props} defaultView={settings.data.defaultCalendarView} />;
}
function DashboardCalendar({ now, defaultView }) {
  const { can } = useAuth();
  const today = todayInParis(now);
  const [selected, setSelected] = useState(() =>
    defaultView === 'year' ? new Date(today.getFullYear(), today.getMonth(), 1) : today,
  );
  const [view, setView] = useState(() =>
    defaultView === 'month' && window.matchMedia?.('(max-width: 599px)').matches
      ? 'week'
      : defaultView,
  );
  const grid = useRef(null);
  const period = calendarPeriod(view, selected);
  const cells =
    view === 'month' && period.cells[35].getMonth() !== selected.getMonth()
      ? period.cells.slice(0, 35)
      : period.cells;
  const cellPrefix = useId();
  const { page, setPage, limit, setLimit } = usePagination(5);
  const [paymentModal, setPaymentModal] = useState(false);
  const canReadPayments = can('payments.read');
  const summary = useResource(
    '/payments/summary',
    { from: dateKey(period.from), to: dateKey(period.to) },
    canReadPayments,
  );
  const paymentMarkers = usePaymentMarkers(canReadPayments, period, summary);
  const byDay = view !== 'year';
  const detailTo = byDay ? selected : new Date(selected.getFullYear(), selected.getMonth() + 1, 0);
  const payments = useResource(
    '/payments',
    {
      ...(byDay ? { date: dateKey(selected) } : { from: dateKey(selected), to: dateKey(detailTo) }),
      page,
      limit,
    },
    canReadPayments,
  );
  const summaryAvailable =
    canReadPayments &&
    summary.current &&
    !summary.loading &&
    !summary.error &&
    Boolean(summary.data);
  const methods =
    canReadPayments && summary.data
      ? paymentMethods.filter((method) => summary.data.acceptedMethods.includes(method.code))
      : [];
  const week = isoWeek(selected);
  const periodTitle =
    view === 'year'
      ? String(selected.getFullYear())
      : view === 'week'
        ? 'Semaine ' + week.number + ' · ' + week.year
        : monthLabel(selected);
  const paymentsPending =
    canReadPayments && (payments.loading || (!payments.current && !payments.error));
  const pending = paymentsPending || (canReadPayments && !summaryAvailable && !summary.error);
  const panel = usePaymentPanel({
    pending,
    date: selected,
    singleDay: byDay,
    total: summaryAvailable
      ? aggregatePayments(summary.data.days, selected, detailTo).totalCents
      : null,
    data: canReadPayments && payments.current && !payments.error ? payments.data : null,
  });
  const { date, singleDay, total, data } = panel;
  const detailTitle = singleDay ? label(date) : monthLabel(date);
  const count = data?.pagination?.total;
  const select = (date, focus = false) => {
    setSelected(date);
    setPage(1);
    if (focus)
      requestAnimationFrame(() =>
        grid.current?.querySelector('[data-date="' + dateKey(date) + '"]')?.focus(),
      );
  };
  const changePeriod = (delta) => {
    setSelected(
      view === 'week'
        ? moveDays(selected, delta * 7)
        : view === 'year'
          ? new Date(selected.getFullYear() + delta, selected.getMonth(), 1)
          : new Date(selected.getFullYear(), selected.getMonth() + delta, 1),
    );
    setPage(1);
  };
  const keydown = (e, date) => {
    const wide = window.matchMedia?.('(min-width: 600px)').matches ?? true;
    const columns = view === 'year' ? (wide ? 3 : 2) : 7;
    const offsets =
      view === 'year'
        ? {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -columns,
            ArrowDown: columns,
            Home: -date.getMonth(),
            End: 11 - date.getMonth(),
          }
        : {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -columns,
            ArrowDown: columns,
            Home: -((date.getDay() + 6) % 7),
            End: 6 - ((date.getDay() + 6) % 7),
          };
    if (Object.hasOwn(offsets, e.key)) {
      e.preventDefault();
      select(
        view === 'year'
          ? new Date(date.getFullYear(), date.getMonth() + offsets[e.key], 1)
          : moveDays(date, offsets[e.key]),
        true,
      );
    }
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const delta = e.key === 'PageUp' ? -1 : 1;
      select(
        view === 'year'
          ? new Date(date.getFullYear() + delta, date.getMonth(), 1)
          : view === 'week'
            ? moveDays(date, delta * 7)
            : new Date(date.getFullYear(), date.getMonth() + delta, 1),
        true,
      );
    }
  };
  return (
    <>
      <PageTitle eyebrow="Votre espace au quotidien" title="Tableau de bord">
        {canReadPayments && can('payments.create') && (
          <button
            className="btn btn-success mobile-action"
            disabled={!summaryAvailable || dateKey(selected) > dateKey(today)}
            title={
              dateKey(selected) > dateKey(today)
                ? 'Un paiement ne peut pas être enregistré à une date future.'
                : undefined
            }
            onClick={() => setPaymentModal(true)}
          >
            <span aria-hidden="true">＋ </span>Ajouter un paiement
          </button>
        )}
      </PageTitle>
      <div className="dashboard-grid d-grid gap-3">
        <Panel className="calendar-panel">
          <div className="calendar-heading">
            <div className="calendar-destination d-flex align-items-center gap-1">
              <div className="calendar-period">
                <h2 aria-live="polite">{periodTitle}</h2>
                {view === 'week' && (
                  <p className="muted mb-0">
                    Du {period.from.toLocaleDateString('fr-FR')} au{' '}
                    {period.to.toLocaleDateString('fr-FR')}
                  </p>
                )}
              </div>
              <input
                type="checkbox"
                className="visually-hidden calendar-options"
                aria-label={
                  'Options du calendrier, ' + (view === 'year' ? periodTitle : monthLabel(selected))
                }
                id={cellPrefix + 'options'}
              />
              <label htmlFor={cellPrefix + 'options'} className="calendar-options-label">
                {view === 'year' ? periodTitle : monthLabel(selected)}{' '}
                <span className="nav-chevron" aria-hidden="true" />
              </label>
              {view !== 'year' && (
                <DatePicker
                  label="Choisir un jour ou un mois"
                  value={dateKey(selected)}
                  onNavigate={select}
                  markers={paymentMarkers}
                />
              )}
            </div>
            <div className="calendar-view-switch" role="group" aria-label="Affichage du calendrier">
              {Object.entries(viewNames).map(([value, name]) => (
                <button
                  key={value}
                  className="btn btn-outline-secondary"
                  aria-pressed={view === value}
                  onClick={() => {
                    setView(value);
                    setPage(1);
                    if (value === 'year')
                      setSelected(new Date(selected.getFullYear(), selected.getMonth(), 1));
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="calendar-controls">
              <button
                className="btn btn-outline-light"
                aria-label={viewNames[view] + (view === 'month' ? ' précédent' : ' précédente')}
                onClick={() => changePeriod(-1)}
              >
                <CalendarChevron previous />
              </button>
              <button
                className="btn btn-outline-secondary"
                onClick={() => {
                  select(today);
                  if (view === 'year')
                    setSelected(new Date(today.getFullYear(), today.getMonth(), 1));
                }}
              >
                Aujourd’hui
              </button>
              <button
                className="btn btn-outline-light"
                aria-label={viewNames[view] + (view === 'month' ? ' suivant' : ' suivante')}
                onClick={() => changePeriod(1)}
              >
                <CalendarChevron />
              </button>
            </div>
          </div>

          {view !== 'year' && (
            <div className={'calendar-weekdays calendar-weekdays--' + view} aria-hidden="true">
              {['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'].map((d) => (
                <span key={d}>
                  {d[0]}
                  <span className="weekday-end">{d.slice(1, 3)}</span>
                </span>
              ))}
            </div>
          )}
          {canReadPayments && summary.error && <ResourceState resource={summary} />}
          <div
            className={'calendar-days calendar-days--' + view}
            role="group"
            aria-label={
              'Calendrier ' + { week: 'hebdomadaire', month: 'mensuel', year: 'annuel' }[view]
            }
            ref={grid}
          >
            {cells.map((d) => {
              const end = view === 'year' ? new Date(d.getFullYear(), d.getMonth() + 1, 0) : d;
              const active =
                view === 'year'
                  ? d.getMonth() === selected.getMonth()
                  : dateKey(d) === dateKey(selected);
              const current =
                view === 'year'
                  ? d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth()
                  : dateKey(d) === dateKey(today);
              return (
                <button
                  key={dateKey(d)}
                  data-date={dateKey(d)}
                  aria-label={view === 'year' ? monthLabel(d) : label(d)}
                  aria-describedby={canReadPayments ? cellPrefix + dateKey(d) : undefined}
                  aria-current={current ? (view === 'year' ? 'true' : 'date') : undefined}
                  aria-pressed={active}
                  tabIndex={active ? 0 : -1}
                  className={
                    'calendar-day ' +
                    (view === 'month' && d.getMonth() !== selected.getMonth() ? 'adjacent ' : '') +
                    (current ? 'today' : '')
                  }
                  onClick={() => select(d)}
                  onKeyDown={(e) => keydown(e, d)}
                >
                  <span className="day-number">
                    {view === 'year'
                      ? d.toLocaleDateString('fr-FR', { month: 'long' })
                      : d.getDate()}
                  </span>
                  {canReadPayments && (
                    <PaymentTotals
                      totals={aggregatePayments(summary.data?.days, d, end)}
                      methods={methods}
                      available={summaryAvailable}
                      id={cellPrefix + dateKey(d)}
                    />
                  )}
                </button>
              );
            })}
          </div>
          {canReadPayments && (
            <label className="check-label form-switch ps-0 text-body-secondary calendar-breakdown">
              <input
                id={cellPrefix + 'breakdown'}
                type="checkbox"
                className="form-check-input m-0"
                role="switch"
              />
              Détail par moyen de paiement
            </label>
          )}
          <div className="calendar-foot">
            <span>
              <i aria-hidden="true" /> {view === 'year' ? 'Mois courant' : 'Aujourd’hui'}
            </span>
            {canReadPayments && (
              <span className="payment-legend" aria-label="Légende des moyens de paiement">
                {methods.map((method) => (
                  <span className="payment-legend-item" key={method.code}>
                    <PaymentMethodIcon method={method.code} />
                    <span aria-hidden="true">{method.label}</span>
                  </span>
                ))}
              </span>
            )}
          </div>
        </Panel>
        <div className="quiet-panel" data-fade={panel.fade}>
          <section className="payment-summary">
            <h3>{detailTitle}</h3>
            {canReadPayments && (
              <>
                <p className="visually-hidden">
                  Total : {total === null ? '…' : formatMoney(total)}
                </p>
                <p aria-hidden="true" className="payment-day-total">
                  {total === null
                    ? summary.error
                      ? '—'
                      : panel.slow && <PaymentPlaceholder />
                    : (total / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
                </p>
                <span className="payment-count" aria-busy={paymentsPending}>
                  {panel.slow && paymentsPending ? (
                    <PaymentPlaceholder />
                  ) : (
                    count != null && (
                      <span className="payment-result">
                        {count} paiement{count > 1 ? 's' : ''}
                      </span>
                    )
                  )}
                </span>
                {!singleDay && (
                  <p className="muted mb-0">
                    Du {date.toLocaleDateString('fr-FR')} au{' '}
                    {new Date(date.getFullYear(), date.getMonth() + 1, 0).toLocaleDateString(
                      'fr-FR',
                    )}
                  </p>
                )}
              </>
            )}
          </section>
          <Panel className="payment-detail">
            {canReadPayments ? (
              <>
                <h2>{singleDay ? 'Détail du jour' : 'Détail de la période'}</h2>
                <PaymentDetailBody
                  resource={payments}
                  pending={paymentsPending}
                  slow={panel.slow && paymentsPending}
                >
                  {data && (
                    <>
                      {data.items.length === 0 ? (
                        <p className="muted">
                          {singleDay
                            ? 'Aucun paiement enregistré pour ce jour.'
                            : 'Aucun paiement enregistré pour cette période.'}
                        </p>
                      ) : (
                        <ul
                          className="payment-list list-unstyled mb-0"
                          aria-label={singleDay ? 'Paiements du jour' : 'Paiements de la période'}
                        >
                          {data.items.map((payment) => (
                            <li
                              key={payment.id}
                              className="d-flex align-items-center gap-3 border-bottom"
                            >
                              <span aria-hidden="true">
                                <PaymentMethodIcon method={payment.method} />
                              </span>
                              <div className="payment-row-heading">
                                <div>
                                  <strong>
                                    {payment.patient?.lastName} {payment.patient?.firstName}
                                  </strong>
                                  <div className="payment-method-line">
                                    <span className="muted">
                                      {
                                        paymentMethods.find(
                                          (method) => method.code === payment.method,
                                        )?.label
                                      }
                                      {!singleDay &&
                                        ' · ' + payment.date.split('-').reverse().join('/')}
                                    </span>
                                    {['cash', 'cheque'].includes(payment.method) && (
                                      <PaymentDepositBadge payment={payment} />
                                    )}
                                  </div>
                                </div>
                                <div className="payment-row-actions">
                                  <strong>{formatMoney(payment.amountCents)}</strong>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                      {data.pagination &&
                        (data.pagination.totalPages > 1 || data.pagination.limit !== 5) && (
                          <Pagination
                            data={data.pagination}
                            page={data.pagination.page}
                            setPage={setPage}
                            limit={data.pagination.limit}
                            setLimit={setLimit}
                            disabled={pending}
                            itemLabel="paiement(s)"
                            showPageSummary={false}
                          />
                        )}
                    </>
                  )}
                </PaymentDetailBody>
              </>
            ) : (
              <p className="muted">Vous ne disposez pas du droit de consulter les paiements.</p>
            )}
          </Panel>
        </div>
      </div>
      {paymentModal && (
        <PaymentModal
          date={dateKey(selected)}
          today={dateKey(today)}
          acceptedMethods={summary.data?.acceptedMethods ?? []}
          onCancel={() => setPaymentModal(false)}
          onSaved={(payment) => {
            const [year, monthNumber, day] = payment.date.split('-').map(Number);
            select(new Date(year, monthNumber - 1, day));
            if (view === 'year') setSelected(new Date(year, monthNumber - 1, 1));
            setPaymentModal(false);
            summary.reload();
            payments.reload();
          }}
        />
      )}
    </>
  );
}

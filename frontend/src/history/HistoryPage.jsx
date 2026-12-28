// @ts-check
import BootstrapForm from '../components/BootstrapForm.jsx';
import FilterPanel from '../components/FilterPanel.jsx';
import { useState } from 'react';
import {
  actionLabel,
  actionDescription,
  entityLabel,
  scopeLabel,
  labeledOptions,
} from './labels.js';
import './history.css';
import {
  PageTitle,
  Panel,
  Pagination,
  usePagination,
  ResourceState,
  useResource,
} from '../components/shared.jsx';
const blank = { actorId: '', action: '', entity: '', from: '', to: '' };
export default function HistoryPage() {
  const [filters, setFilters] = useState(blank);
  const [query, setQuery] = useState({});
  const { page, setPage, limit, setLimit } = usePagination(25);
  const resource = useResource('/history', { ...query, page, limit });
  const options = useResource('/history/options');
  const dateErrors =
    filters.from && filters.to && filters.from > filters.to
      ? { to: 'La date de fin doit être égale ou postérieure à la date de début.' }
      : {};
  const change = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    if (!next.from || !next.to || next.from <= next.to) {
      setPage(1);
      setQuery(Object.fromEntries(Object.entries(next).filter(([, item]) => item)));
    }
  };
  return (
    <>
      <PageTitle eyebrow="Traçabilité du cabinet" title="Historique" />
      <ResourceState resource={options} />
      <BootstrapForm
        errors={resource.fieldErrors}
        validate={() => dateErrors}
        onReset={() => {
          setFilters(blank);
          setQuery({});
          setPage(1);
        }}
      >
        <FilterPanel
          errors={{ ...resource.fieldErrors, ...dateErrors }}
          actions={
            <button className="btn btn-outline-info" type="reset">
              Effacer
            </button>
          }
          fields={[
            {
              name: 'from',
              type: 'date',
              label: 'Du (UTC)',
              value: filters.from,
              onChange: (value) => change('from', value),
            },
            {
              name: 'to',
              type: 'date',
              label: 'Au (UTC)',
              value: filters.to,
              onChange: (value) => change('to', value),
            },
            {
              name: 'actorId',
              type: 'select',
              label: 'Utilisateur',
              value: filters.actorId,
              onChange: (value) => change('actorId', value),
              emptyLabel: 'Tous les utilisateurs',
              disabled: options.loading || Boolean(options.error),
              options: (options.data?.actors ?? [])
                .map((actor) => ({ value: actor.id, label: actor.label }))
                .sort((a, b) => a.label.localeCompare(b.label, 'fr')),
            },
            {
              name: 'action',
              type: 'select',
              label: 'Action',
              value: filters.action,
              onChange: (value) => change('action', value),
              emptyLabel: 'Toutes les actions',
              disabled: options.loading || Boolean(options.error),
              options: labeledOptions(options.data?.actions, actionLabel),
            },
            {
              name: 'entity',
              type: 'select',
              label: 'Catégorie',
              value: filters.entity,
              onChange: (value) => change('entity', value),
              emptyLabel: 'Toutes les catégories',
              disabled: options.loading || Boolean(options.error),
              options: labeledOptions(options.data?.entities, entityLabel),
            },
          ]}
        />
      </BootstrapForm>
      <Panel>
        <ResourceState resource={resource} />
        <table className="data-table">
          <caption className="visually-hidden">Actions auditées</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Action</th>
              <th>Catégorie</th>
              <th>Utilisateur</th>
              <th>Éléments concernés</th>
            </tr>
          </thead>
          <tbody>
            {resource.data?.items.map((r) => (
              <tr key={r.id}>
                <td data-label="Date">
                  {new Date(r.createdAt).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}
                </td>
                <td data-label="Action">
                  {actionLabel(r.action)}
                  {actionDescription(r.action) && (
                    <small className="d-block muted">{actionDescription(r.action)}</small>
                  )}
                  <details className="history-reference">
                    <summary>Références techniques</summary>
                    <dl>
                      <dt>Événement</dt>
                      <dd>{r.id}</dd>
                      <dt>Code de l’action</dt>
                      <dd>{r.action}</dd>
                      <dt>Catégorie</dt>
                      <dd>{r.entity}</dd>
                      {r.entityId && (
                        <>
                          <dt>Élément concerné</dt>
                          <dd>{r.entityId}</dd>
                        </>
                      )}
                      {r.actorId && (
                        <>
                          <dt>Utilisateur</dt>
                          <dd>{r.actorId}</dd>
                        </>
                      )}
                    </dl>
                  </details>
                </td>
                <td data-label="Catégorie">{entityLabel(r.entity)}</td>
                <td data-label="Utilisateur">
                  {r.actorName ||
                    (r.actorId ? 'Utilisateur indisponible' : 'Utilisateur non connecté')}
                </td>
                <td data-label="Éléments concernés">{scopeLabel(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!resource.loading && !resource.data?.items.length && (
          <p className="empty-state">Aucune action pour ces filtres.</p>
        )}
        <Pagination
          data={resource.data?.pagination}
          page={page}
          setPage={setPage}
          limit={limit}
          setLimit={setLimit}
          disabled={resource.loading}
        />
      </Panel>
    </>
  );
}

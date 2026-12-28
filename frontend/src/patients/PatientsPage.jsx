// @ts-check
import FilterPanel from '../components/FilterPanel.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  PageTitle,
  Panel,
  useResource,
  ResourceState,
  Pagination,
  usePagination,
  useTask,
  ConfirmDialog,
} from '../components/shared.jsx';
export default function PatientsPage() {
  const { can } = useAuth();
  const task = useTask();
  const [selected, setSelected] = useState(null);
  const { page, setPage, limit, setLimit } = usePagination(5);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [archived, setArchived] = useState('all');
  const [sort, setSort] = useState('lastName');
  const [direction, setDirection] = useState('ASC');
  useEffect(() => {
    if (search === query) return undefined;
    const timer = window.setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, query, setPage]);
  const resource = useResource('/patients', {
    page,
    search: query,
    archived,
    sort,
    direction,
    limit,
  });
  return (
    <>
      <PageTitle eyebrow="Gestion patientèle" title="Patientèle">
        {can('patients.create') && (
          <Link className="btn btn-outline-success patient-create" to="/patients/new">
            <span aria-hidden="true">+ </span>Créer un patient
          </Link>
        )}
      </PageTitle>
      <FilterPanel
        className="patient-filters"
        keepSearchVisible
        errors={resource.fieldErrors}
        fields={[
          {
            name: 'search',
            type: 'search',
            ariaLabel: 'Rechercher un patient',
            value: search,
            onChange: setSearch,
            maxLength: 100,
            placeholder: 'Rechercher un patient',
          },
          {
            name: 'archived',
            type: 'select',
            label: 'Statut',
            value: archived,
            onChange: (value) => {
              setArchived(value);
              setQuery(search);
              setPage(1);
            },
            options: [
              { value: 'false', label: 'Actifs' },
              { value: 'true', label: 'Inactifs' },
              { value: 'all', label: 'Tous' },
            ],
          },
          {
            name: 'sort',
            type: 'select',
            label: 'Tri',
            value: sort,
            onChange: (value) => {
              setSort(value);
              setQuery(search);
              setPage(1);
            },
            options: [
              { value: 'lastName', label: 'Nom' },
              { value: 'firstName', label: 'Prénom' },
              { value: 'createdAt', label: 'Création' },
            ],
          },
          {
            name: 'direction',
            type: 'select',
            label: 'Ordre',
            value: direction,
            onChange: (value) => {
              setDirection(value);
              setQuery(search);
              setPage(1);
            },
            options: [
              { value: 'ASC', label: 'Croissant' },
              { value: 'DESC', label: 'Décroissant' },
            ],
          },
        ]}
      />
      <Panel className="patient-results">
        <ResourceState resource={resource} />
        {!resource.loading && resource.data?.items.length === 0 && (
          <div className="empty-state">
            <h2>Aucun patient trouvé</h2>
            <p>Modifiez vos filtres ou créez votre première fiche.</p>
          </div>
        )}
        {resource.data?.items.length > 0 && (
          <>
            <div className="patient-count d-flex d-sm-none justify-content-between text-body-secondary small pb-2 border-bottom">
              <span>
                {resource.data.pagination.total} patient
                {resource.data.pagination.total > 1 ? 's' : ''}
              </span>
              <span>
                {{ lastName: 'Nom', firstName: 'Prénom', createdAt: 'Création' }[sort]}{' '}
                {sort === 'createdAt'
                  ? direction === 'ASC'
                    ? '↑'
                    : '↓'
                  : direction === 'ASC'
                    ? 'A–Z'
                    : 'Z–A'}
              </span>
            </div>
            <table className="data-table patient-table">
              <caption className="visually-hidden">Patients du cabinet</caption>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Téléphone</th>
                  <th>Email</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {resource.data.items.map((p) => (
                  <tr key={p.id}>
                    <td data-label="Patient">
                      <label className="patient-toggle d-sm-none">
                        <input
                          id={'patient-details-' + p.id}
                          type="checkbox"
                          className="visually-hidden"
                          aria-label={'Détails de ' + p.lastName + ' ' + p.firstName}
                        />
                        <span className="nav-chevron" aria-hidden="true" />
                      </label>
                      <div className="d-flex align-items-center gap-2">
                        <span
                          className={
                            'avatar d-grid rounded-circle ' +
                            (p.archived ? 'tone-danger' : 'tone-success')
                          }
                          aria-hidden="true"
                        >
                          {p.firstName?.[0]}
                          {p.lastName?.[0]}
                        </span>
                        <div className="patient-name">
                          <strong>
                            {p.lastName} {p.firstName}
                          </strong>
                          <span className="d-block d-sm-none muted small">{p.phone || '—'}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Téléphone">{p.phone || '—'}</td>
                    <td data-label="Email">{p.email || '—'}</td>
                    <td data-label="Statut">
                      <span className={'status-badge' + (p.archived ? ' inactive' : '')}>
                        {p.archived ? 'Inactif' : 'Actif'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex flex-wrap gap-2">
                        <Link className="btn btn-outline-info" to={'/patients/' + p.id}>
                          Ouvrir
                        </Link>
                        {can('patients.archive') && (
                          <button
                            type="button"
                            className={'btn btn-outline-' + (p.archived ? 'success' : 'danger')}
                            disabled={task.busy}
                            onClick={() => setSelected(p)}
                            aria-label={
                              (p.archived ? 'Activer ' : 'Désactiver ') +
                              p.lastName +
                              ' ' +
                              p.firstName
                            }
                          >
                            {p.archived ? 'Activer' : 'Désactiver'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <Pagination
          data={resource.data?.pagination}
          page={page}
          setPage={setPage}
          limit={limit}
          setLimit={setLimit}
          disabled={resource.loading || task.busy}
          itemLabel="patient(s)"
        />
      </Panel>
      {selected && (
        <ConfirmDialog
          title={selected.archived ? 'Activer ce patient ?' : 'Désactiver ce patient ?'}
          tone={selected.archived ? 'success' : 'danger'}
          busy={task.busy}
          onCancel={() => setSelected(null)}
          onConfirm={async () => {
            const result = await task.run(
              () =>
                api.patch('/patients/' + selected.id + '/status', {
                  active: selected.archived,
                  version: selected.version,
                }),
              selected.archived ? 'Patient activé.' : 'Patient désactivé.',
              selected.archived ? 'success' : 'danger',
            );
            if (result) {
              setSelected(null);
              resource.reload();
            }
          }}
        >
          {selected.archived
            ? 'Le patient sera de nouveau actif.'
            : 'La fiche sera conservée. Vous pourrez réactiver le patient à tout moment.'}
        </ConfirmDialog>
      )}
    </>
  );
}

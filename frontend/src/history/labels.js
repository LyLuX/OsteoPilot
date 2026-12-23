const actions = {
  'auth.login': 'Connexion',
  'auth.login.denied': 'Connexion refusée',
  'auth.logout': 'Déconnexion',
  'auth.refresh': 'Session prolongée',
  'users.bootstrap': 'Création du premier administrateur',
  'users.create': 'Création d’un utilisateur',
  'users.update': 'Modification d’un utilisateur',
  'roles.create': 'Création d’un rôle',
  'roles.update': 'Modification d’un rôle',
  'permissions.update': 'Modification des permissions d’un rôle',
  'patients.create': 'Création d’un patient',
  'patients.update': 'Modification d’un patient',
  'patients.archive': 'Désactivation d’un patient',
  'patients.activate': 'Réactivation d’un patient',
  'patients.import': 'Import de patients',
  'patients.export': 'Export de patients',
  'payments.create': 'Enregistrement d’un paiement',
  'payments.delete': 'Suppression d’un paiement',
  'payments.bank-deposit.mark': 'Remise en banque d’un paiement',
  'payments.bank-deposit.unmark': 'Annulation d’une remise en banque',
  'payments.deposit-slip.create': 'Archivage d’un bordereau de remise',
  'payments.deposit-slip.recover': 'Reconstitution automatique d’un ancien bordereau de remise',
  'payments.deposit-slip.cancel': 'Annulation d’un bordereau de remise',
  'payments.deposit-slip.delete': 'Suppression d’un bordereau reconstitué',
  'settings.update': 'Modification des informations du cabinet',
  'settings.calendar.update': 'Modification du calendrier des paiements',
  'settings.payment-methods.update': 'Modification des moyens de paiement acceptés',
  'settings.tariffs.create': 'Création d’un tarif',
  'settings.tariffs.update': 'Modification d’un tarif',
};
const entities = {
  patient: 'Patients',
  user: 'Utilisateurs',
  role: 'Rôles et permissions',
  settings: 'Paramétrage du cabinet',
  session: 'Sessions',
  auth: 'Connexions',
  payment: 'Paiements',
  'deposit-slip': 'Bordereaux de remise',
  tariff: 'Tarifs',
};
export const actionLabel = (value) =>
  Object.hasOwn(actions, value) ? actions[value] : `Action non reconnue (${value})`;
export const actionDescription = (value) =>
  value === 'payments.deposit-slip.recover'
    ? 'Bordereau recréé à partir d’une ancienne remise, sans nouveau dépôt en banque.'
    : '';
export const entityLabel = (value) => entities[value] ?? 'Autre catégorie';
export function scopeLabel(row) {
  if (row.action === 'patients.import')
    return `${row.count} patient${row.count > 1 ? 's' : ''} importé${row.count > 1 ? 's' : ''}`;
  if (row.action === 'patients.export')
    return `${row.count} patient${row.count > 1 ? 's' : ''} exporté${row.count > 1 ? 's' : ''}`;
  if (
    [
      'payments.deposit-slip.create',
      'payments.deposit-slip.recover',
      'payments.deposit-slip.cancel',
    ].includes(row.action)
  )
    return `${row.count} paiement${row.count > 1 ? 's' : ''} sur le bordereau`;
  const units = {
    patient: ['patient', 'patients'],
    user: ['utilisateur', 'utilisateurs'],
    role: ['rôle', 'rôles'],
    session: ['session', 'sessions'],
    auth: ['tentative', 'tentatives'],
    payment: ['paiement', 'paiements'],
    'deposit-slip': ['bordereau', 'bordereaux'],
    tariff: ['tarif', 'tarifs'],
    settings: ['paramétrage', 'paramétrages'],
  };
  return `${row.count} ${(units[row.entity] ?? ['élément', 'éléments'])[row.count > 1 ? 1 : 0]}`;
}
export function labeledOptions(values, label) {
  return (values ?? [])
    .map((value) => ({ value, label: label(value) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'));
}

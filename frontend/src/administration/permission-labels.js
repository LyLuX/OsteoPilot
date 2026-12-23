const labels = {
  'dashboard.read': 'Consulter le tableau de bord',
  'payments.read': 'Consulter les paiements et les totaux',
  'payments.create': 'Enregistrer un paiement',
  'payments.deposit': 'Effectuer un dépôt et imprimer son bordereau',
  'payments.deposit.cancel.paiement': 'Annuler le dépôt d’un seul paiement',
  'payments.deposit.cancel.deposit':
    'Annuler un dépôt entier ou tous les dépôts d’un moyen de paiement',
  'payments.deposits.read': 'Consulter l’historique des dépôts',
  'payments.deposits.reprint': 'Réimprimer un bordereau de dépôt',
  'payments.deposits.delete': 'Supprimer un bordereau reconstitué',
  'payments.delete': 'Supprimer un paiement',
  'patients.read': 'Consulter la liste et les fiches des patients',
  'patients.create': 'Créer une fiche patient',
  'patients.update': 'Modifier une fiche patient',
  'patients.archive': 'Désactiver ou réactiver une fiche patient',
  'patients.import': 'Importer des fiches patients',
  'patients.export': 'Exporter des fiches patients',
  'users.read': 'Consulter les comptes utilisateurs',
  'users.create': 'Créer un compte utilisateur',
  'users.update': 'Modifier un compte utilisateur et ses rôles',
  'roles.read': 'Consulter les rôles',
  'roles.create': 'Créer un rôle',
  'roles.update': 'Renommer un rôle',
  'permissions.read': 'Consulter les permissions',
  'permissions.update': 'Modifier les permissions d’un rôle',
  'settings.read': 'Consulter les paramètres du cabinet',
  'settings.update': 'Modifier les paramètres du cabinet, les tarifs et les moyens de paiement',
  'history.read': 'Consulter l’historique des actions',
  'theme.toggle': 'Basculer entre le thème clair et le thème sombre',
};

export function permissionLabel(name) {
  return Object.hasOwn(labels, name) ? labels[name] : name;
}

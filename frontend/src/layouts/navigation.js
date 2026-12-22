const patients =
  'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3a4 4 0 0 1 0 8m2 3a5 5 0 0 1 4 5v2';
const transfer = 'M3 7h17l-4-4m4 4-4 4M21 17H4l4 4m-4-4 4-4';
const settings =
  'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0';
const tag = 'M3 11l9-8h8v8l-9 10-8-8zM16 7h.1';
export const navigation = [
  {
    label: 'Vue d’ensemble',
    direct: true,
    items: [
      {
        label: 'Tableau de bord',
        path: '/dashboard',
        permission: 'dashboard.read',
        shortcut: 'Tableau de bord',
        icon: 'M3 5h18v14H3zM3 10h18M6 15h4',
      },
    ],
  },
  {
    label: 'Patientèle',
    key: 'patients',
    icon: patients,
    items: [
      {
        label: 'Patientèle',
        shortcut: 'Patients',
        path: '/patients',
        permission: 'patients.read',
        icon: patients,
      },
      {
        label: 'Importer / Exporter',
        path: '/patients/transfer',
        permission: 'patients.import',
        anyPermission: 'patients.export',
        icon: transfer,
      },
    ],
  },
  {
    label: 'Remises',
    key: 'payments',
    icon: tag,
    items: [
      {
        label: 'Déposer',
        shortcut: 'Remises',
        path: '/payments/deposit',
        permission: 'payments.read',
        icon: transfer,
      },
    ],
  },
  {
    label: 'Traçabilité',
    direct: true,
    items: [
      {
        label: 'Historique',
        path: '/history',
        permission: 'history.read',
        icon: 'M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l3 2',
      },
    ],
  },
  {
    label: 'Administration',
    key: 'administration',
    icon: settings,
    items: [
      {
        label: 'Utilisateurs',
        path: '/administration/users',
        permission: 'users.read',
        icon: 'M4 21a8 7 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
      },
      {
        label: 'Paramétrage',
        path: '/administration/settings',
        permission: 'settings.read',
        icon: settings,
      },
      {
        label: 'Rôles',
        path: '/administration/roles',
        permission: 'roles.read',
        icon: 'M12 2l9 4v5q0 7-9 11-9-4-9-11V6Z',
      },
      {
        label: 'Permissions',
        path: '/administration/permissions',
        permission: 'permissions.read',
        icon: 'M4 12l5 5L20 6',
      },
    ],
  },
];

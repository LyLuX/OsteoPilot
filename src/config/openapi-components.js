import { calendarViews } from '../modules/administration/calendar-settings.js';
import { paymentMethodCodes } from '../modules/administration/payment-methods.js';
export const components = {
  securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'osteopilot.access' } },
  schemas: {
    PatientImportPreviewRow: {
      type: 'object',
      additionalProperties: false,
      required: ['line', 'lastName', 'firstName'],
      properties: {
        line: { type: 'integer', minimum: 2, maximum: 1001 },
        lastName: { type: 'string', maxLength: 100 },
        firstName: { type: 'string', maxLength: 100 },
      },
    },
    PatientImportResult: {
      type: 'object',
      additionalProperties: false,
      required: ['imported', 'skipped'],
      description:
        'Noms enregistrés en majuscules, prénoms avec leur première lettre en majuscule et le reste en minuscules. Doublons existants (même archivés) ou répétés dans le CSV ignorés sans écrasement. Revalidation transactionnelle à la confirmation ; toute autre erreur annule les créations.',
      properties: {
        imported: { type: 'integer', minimum: 0, maximum: 1000 },
        skipped: { type: 'integer', minimum: 0, maximum: 1000 },
      },
    },
    Error: {
      type: 'object',
      required: ['success', 'error'],
      properties: {
        success: { type: 'boolean', enum: [false] },
        error: {
          type: 'object',
          required: ['message'],
          properties: {
            message: { type: 'string' },
            details: { type: 'array', items: { type: 'object' } },
          },
        },
      },
    },
    Tariff: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'label', 'amountCents', 'version'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        label: { type: 'string', minLength: 1, maxLength: 100 },
        amountCents: { type: 'integer', minimum: 1, maximum: 99999999 },
        version: { type: 'integer', minimum: 1 },
      },
    },
    Tariffs: {
      type: 'object',
      additionalProperties: false,
      required: ['tariffs'],
      properties: { tariffs: { type: 'array', maxItems: 100, items: ref('Tariff') } },
    },
    CancellableDeposits: {
      type: 'object',
      additionalProperties: false,
      required: ['method', 'items'],
      description:
        'Tous les dépôts espèces ou chèques, toutes pages, sans données personnelles. 5 000 maximum, erreur 422 au-delà sans tronquage. Tableau vide si aucun dépôt. Droits payments.read et payments.deposit.cancel.deposit.',
      properties: {
        method: { type: 'string', enum: ['cash', 'cheque'] },
        items: {
          type: 'array',
          maxItems: 5000,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['id', 'version'],
            properties: {
              id: { type: 'string', format: 'uuid' },
              version: { type: 'integer', minimum: 1, maximum: 4294967295 },
            },
          },
        },
      },
    },
    CancelledSlip: {
      type: 'object',
      additionalProperties: false,
      required: ['count'],
      description: 'Nombre de paiements remis à disposition par cette annulation de bordereau.',
      properties: { count: { type: 'integer', minimum: 1, maximum: 5000 } },
    },
    CancelledDeposits: {
      type: 'object',
      additionalProperties: false,
      required: ['count'],
      description:
        'Annulation atomique de tous les dépôts du type confirmé, sous payments.read et payments.deposit.cancel.deposit. confirmed=true et Idempotency-Key requis. Versions et ensemble exact revérifiés sous verrou ; ajout, retrait ou modification d’un dépôt entraîne 409. Aucun dépôt entraîne 422. Montants et dates préservés, audit minimal par paiement et reprise idempotente.',
      properties: { count: { type: 'integer', minimum: 1, maximum: 5000 } },
    },
    PaymentDepositPreview: {
      type: 'object',
      additionalProperties: false,
      required: ['method', 'cabinetName', 'items', 'totalCents'],
      description:
        'Aperçu sans écriture. Sélection exclusive espèces/chèques, toutes pages, 5 000 paiements maximum. Exige payments.read et payments.deposit. Seuls les paiements non déposés sont inclus. Une sélection individuelle devenue indisponible est refusée (409).',
      properties: {
        method: { type: 'string', enum: ['cash', 'cheque'] },
        cabinetName: {
          type: 'string',
          minLength: 1,
          maxLength: 100,
          description:
            'Nom du cabinet configuré, projeté seul sans droit settings.read ; absence refusée (422).',
        },
        totalCents: { type: 'integer', minimum: 1 },
        items: {
          type: 'array',
          minItems: 1,
          maxItems: 5000,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['id', 'version', 'date', 'amountCents', 'chequeNumber', 'patient'],
            properties: {
              id: { type: 'string', format: 'uuid' },
              version: { type: 'integer', minimum: 1, maximum: 4294967294 },
              date: { type: 'string', format: 'date' },
              amountCents: { type: 'integer', minimum: 1 },
              chequeNumber: {
                type: ['string', 'null'],
                maxLength: 30,
                pattern: '^[0-9]+$',
                description:
                  'Numéro du chèque avec ses zéros initiaux ; null si non renseigné ou pour les espèces.',
              },
              patient: {
                type: 'object',
                additionalProperties: false,
                required: ['firstName', 'lastName'],
                properties: { firstName: { type: 'string' }, lastName: { type: 'string' } },
              },
            },
          },
        },
      },
    },
    PaymentDepositBatch: {
      type: 'object',
      additionalProperties: false,
      required: ['ids', 'totalCents', 'slip'],
      description:
        'Dépôt de la sélection exacte du bordereau, avant ouverture de la boîte d’impression. Versions revérifiées sous verrou, refus global en cas de conflit, audit par paiement, archivage immuable du bordereau et idempotence atomiques. Aucun nom ni numéro de chèque dans les audits.',
      properties: {
        slip: ref('DepositSlip'),
        ids: {
          type: 'array',
          minItems: 1,
          maxItems: 5000,
          uniqueItems: true,
          items: { type: 'string', format: 'uuid' },
        },
        totalCents: { type: 'integer', minimum: 1 },
      },
    },
    DepositSlipDeleted: {
      type: 'object',
      additionalProperties: false,
      required: ['id'],
      description:
        'Suppression définitive d’un bordereau reconstitué uniquement. Original refusé (409), UUID absent (404). Confirmation, origine, CSRF, droits de lecture et payments.deposits.delete obligatoires. Audit minimal et suppression dans la même transaction ; aucun effet sur les paiements.',
      properties: { id: { type: 'string', format: 'uuid' } },
    },
    DepositSlipSummary: {
      type: 'object',
      required: [
        'id',
        'createdAt',
        'method',
        'cabinetName',
        'paymentCount',
        'totalCents',
        'reconstructed',
        'cancelledCount',
        'cancelledCents',
        'netCents',
      ],
      properties: {
        id: { type: 'string', format: 'uuid' },
        createdAt: { type: 'string', format: 'date-time' },
        method: { type: 'string', enum: ['cash', 'cheque'] },
        cabinetName: { type: 'string', minLength: 1, maxLength: 100 },
        paymentCount: { type: 'integer', minimum: 1, maximum: 5000 },
        totalCents: {
          type: 'integer',
          minimum: 1,
          maximum: 499999995000,
          description: 'Montant initial du dépôt en centimes.',
        },
        cancelledCount: {
          type: 'integer',
          minimum: 0,
          maximum: 5000,
          description:
            'Nombre de lignes annulées. Le dépôt est annulé lorsque ce nombre atteint paymentCount.',
        },
        cancelledCents: {
          type: 'integer',
          minimum: 0,
          maximum: 499999995000,
          description: 'Montant annulé en centimes.',
        },
        netCents: {
          type: 'integer',
          minimum: 0,
          maximum: 499999995000,
          description: 'Montant restant après déduction des annulations.',
        },
        reconstructed: {
          type: 'boolean',
          description:
            'Ancien lot récupéré : identités disponibles à la migration, non garanties identiques au document initial. Les lots incomplets ne sont pas récupérés.',
        },
      },
    },
    DepositSlip: {
      allOf: [
        ref('DepositSlipSummary'),
        {
          type: 'object',
          required: ['items'],
          properties: {
            items: {
              type: 'array',
              minItems: 1,
              maxItems: 5000,
              items: {
                type: 'object',
                additionalProperties: false,
                required: [
                  'id',
                  'version',
                  'date',
                  'amountCents',
                  'chequeNumber',
                  'patient',
                  'cancelled',
                ],
                properties: {
                  cancelled: {
                    type: 'boolean',
                    description:
                      'Dépôt annulé sur ce bordereau, même après un nouveau dépôt du paiement.',
                  },
                  id: { type: 'string', format: 'uuid' },
                  version: { type: 'integer', minimum: 1 },
                  date: { type: 'string', format: 'date' },
                  amountCents: { type: 'integer', minimum: 1 },
                  chequeNumber: { type: ['string', 'null'], maxLength: 30 },
                  patient: {
                    type: 'object',
                    additionalProperties: false,
                    required: ['firstName', 'lastName'],
                    properties: { firstName: { type: 'string' }, lastName: { type: 'string' } },
                  },
                },
              },
            },
          },
        },
      ],
      description:
        'Document immuable archivé au dépôt : nom du cabinet, identités minimales, dates, numéros de chèques et montants. Lecture de l’historique sous payments.read et payments.deposits.read ; le détail pour réimpression exige aussi payments.deposits.reprint. Les documents originaux ne sont pas supprimables ; les reconstitués sont supprimables sous payments.deposits.delete sans modifier les paiements.',
    },
    Payments: {
      ...paginated('Payment'),
      required: ['items', 'pagination', 'pendingDeposits', 'depositedPayments'],
      properties: {
        ...paginated('Payment').properties,
        depositedPayments: {
          type: 'object',
          additionalProperties: false,
          required: ['cash', 'cheque'],
          description:
            'Nombre de paiements déjà déposés par type, toutes pages et dates confondues. Un type reste sélectionnable pour annuler ses dépôts même si pendingDeposits vaut zéro.',
          properties: {
            cash: { type: 'integer', minimum: 0 },
            cheque: { type: 'integer', minimum: 0 },
          },
        },
        pendingDeposits: {
          type: 'object',
          additionalProperties: false,
          required: ['cash', 'cheque'],
          description:
            'Nombre de paiements à déposer par type, toutes pages et dates confondues, indépendamment des filtres de la liste.',
          properties: {
            cash: { type: 'integer', minimum: 0 },
            cheque: { type: 'integer', minimum: 0 },
          },
        },
      },
      description:
        'Liste paginée de tous les paiements sans filtre de date, y compris moyens et patients désactivés. Filtre facultatif par jour ou période inclusive de 366 jours maximum. Tri par date et création décroissantes, puis UUID croissant. Droit payments.read requis.',
    },
    PaymentDeleted: {
      type: 'object',
      additionalProperties: false,
      required: ['id'],
      properties: { id: { type: 'string', format: 'uuid' } },
    },
    PatientPayments: {
      ...paginated('Payment'),
      description:
        'Toutes les dates, y compris patients désactivés et moyens désactivés. Droits patients.read et payments.read requis. Le total porte sur tous les paiements du patient, indépendamment de la page.',
      required: ['items', 'pagination', 'summary'],
      properties: {
        ...paginated('Payment').properties,
        summary: {
          type: 'object',
          required: ['totalCents', 'methods'],
          properties: {
            totalCents: { type: 'integer', minimum: 0 },
            methods: {
              type: 'object',
              required: paymentMethodCodes,
              properties: Object.fromEntries(
                paymentMethodCodes.map((code) => [code, { type: 'integer', minimum: 0 }]),
              ),
            },
          },
        },
      },
    },
    Patient: {
      type: 'object',
      additionalProperties: false,
      required: [
        'id',
        'firstName',
        'lastName',
        'phone',
        'email',
        'address',
        'archived',
        'version',
        'createdAt',
        'updatedAt',
      ],
      properties: {
        id: { type: 'string', format: 'uuid' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        phone: { type: 'string' },
        email: { type: 'string' },
        address: { type: 'string' },
        archived: {
          type: 'boolean',
          description:
            'Patient inactif si true. Le statut est modifiable avec patients.archive et une version courante.',
        },
        version: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
    User: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'string', format: 'uuid' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        email: { type: 'string' },
        active: { type: 'boolean' },
        roleIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
        roles: { type: 'array', items: { type: 'string' } },
        permissions: { type: 'array', items: { type: 'string' } },
      },
    },
    Role: {
      type: 'object',
      description:
        'Rôle et permissions attribuées ; GET /roles trie par nombre de permissionIds décroissant avant pagination.',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string' },
        system: { type: 'boolean' },
        permissionIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
      },
    },
    Permission: {
      type: 'object',
      properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' } },
    },
    HistoryOptions: {
      type: 'object',
      additionalProperties: false,
      required: ['actors', 'actions', 'entities'],
      description:
        'Valeurs présentes dans tout le journal, indépendantes des filtres et de la pagination. Noms actuels des utilisateurs uniquement, sans email ni fiche patient. Refus 422 au-delà de 1 000 acteurs ou 100 actions/catégories, sans liste tronquée.',
      properties: {
        actors: {
          type: 'array',
          maxItems: 1000,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['id', 'label'],
            properties: {
              id: { anyOf: [{ type: 'string', format: 'uuid' }, { const: 'anonymous' }] },
              label: { type: 'string' },
            },
          },
        },
        actions: { type: 'array', maxItems: 100, items: { type: 'string' } },
        entities: { type: 'array', maxItems: 100, items: { type: 'string' } },
      },
    },
    Audit: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'string', format: 'uuid' },
        actorId: { type: ['string', 'null'], format: 'uuid' },
        actorName: {
          type: ['string', 'null'],
          description:
            'Prénom et nom actuels de l’utilisateur, null si indisponible ou non connecté.',
        },
        action: { type: 'string' },
        entity: { type: 'string' },
        entityId: { type: ['string', 'null'], format: 'uuid' },
        count: { type: 'integer' },
        createdAt: { type: 'string', format: 'date-time' },
      },
    },
    Pagination: {
      type: 'object',
      properties: Object.fromEntries(
        ['page', 'limit', 'total', 'totalPages'].map((p) => [p, { type: 'integer' }]),
      ),
    },
    PaymentPatient: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'firstName', 'lastName'],
      properties: {
        id: { type: 'string', format: 'uuid' },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
      },
    },
    Payment: {
      type: 'object',
      additionalProperties: false,
      required: [
        'id',
        'patientId',
        'date',
        'method',
        'amountCents',
        'createdAt',
        'bankDeposited',
        'chequeNumber',
        'version',
      ],
      properties: {
        id: { type: 'string', format: 'uuid' },
        patientId: { type: 'string', format: 'uuid' },
        date: {
          type: 'string',
          format: 'date',
          description:
            'Jour civil du cabinet Europe/Paris, sans conversion UTC. À la création, toute date postérieure au jour courant à Paris est refusée (422).',
        },
        method: { type: 'string', enum: paymentMethodCodes },
        amountCents: { type: 'integer', minimum: 1, maximum: 99999999 },
        chequeNumber: {
          type: ['string', 'null'],
          maxLength: 30,
          pattern: '^[0-9]+$',
          description:
            'Numéro facultatif de chèque, conservé comme texte avec ses zéros initiaux. Null pour les autres moyens et les anciens paiements sans numéro.',
        },
        bankDeposited: {
          type: ['boolean', 'null'],
          description:
            'Espèces et chèques : false = à déposer, true = déposé en banque. Carte et virement : null (sans objet). Les paiements existants sont initialisés à false sans déduire leur dépôt réel. Tout nouveau dépôt passe par un bordereau dans Gestion paiements ; le PATCH individuel est réservé à l’annulation.',
        },
        version: {
          type: 'integer',
          minimum: 1,
          maximum: 4294967295,
          description:
            'Version à transmettre pour modifier le dépôt. Une version dépassée est refusée (409).',
        },
        createdAt: { type: 'string', format: 'date-time' },
        patient: { $ref: '#/components/schemas/PaymentPatient' },
      },
    },
    PaymentSummary: {
      type: 'object',
      description:
        'Totaux journaliers sur une période inclusive de 366 jours maximum. Les paiements historiques restent inclus même si leur moyen est désormais désactivé.',
      required: ['days', 'acceptedMethods'],
      properties: {
        acceptedMethods: { $ref: '#/components/schemas/PaymentMethods' },
        days: {
          type: 'array',
          maxItems: 366,
          items: {
            type: 'object',
            required: ['date', 'methods', 'totalCents'],
            properties: {
              date: { type: 'string', format: 'date' },
              totalCents: { type: 'integer', minimum: 0 },
              methods: {
                type: 'object',
                additionalProperties: false,
                required: paymentMethodCodes,
                properties: Object.fromEntries(
                  paymentMethodCodes.map((code) => [code, { type: 'integer', minimum: 0 }]),
                ),
              },
            },
          },
        },
      },
    },
    PaymentMethods: {
      type: 'array',
      maxItems: 4,
      uniqueItems: true,
      items: { type: 'string', enum: paymentMethodCodes },
      description:
        'Moyens acceptés : cash (Espèces), card (Carte), cheque (Chèque), transfer (Virement). Une liste vide signifie aucun moyen sélectionné.',
    },
    PaymentMethodsSettings: {
      type: 'object',
      additionalProperties: false,
      required: ['paymentMethods'],
      properties: { paymentMethods: { $ref: '#/components/schemas/PaymentMethods' } },
    },
    CalendarSettings: {
      type: 'object',
      additionalProperties: false,
      required: ['defaultCalendarView'],
      properties: {
        defaultCalendarView: {
          type: 'string',
          enum: calendarViews,
          default: 'month',
          description: 'Vue affichée à l’ouverture du dashboard, partagée par le cabinet.',
        },
      },
    },
    Settings: {
      type: 'object',
      properties: {
        id: { type: 'string', format: 'uuid' },
        name: { type: 'string' },
        address: { type: 'string' },
        phone: { type: 'string' },
        email: { type: 'string' },
        timezone: { type: 'string', enum: ['Europe/Paris'] },
        paymentMethods: { $ref: '#/components/schemas/PaymentMethods' },
        tariffs: { type: 'array', maxItems: 100, items: ref('Tariff') },
        defaultCalendarView: { type: 'string', enum: calendarViews, default: 'month' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  },
};
export function ref(name) {
  return { $ref: '#/components/schemas/' + name };
}
export function paginated(name) {
  return {
    type: 'object',
    properties: { items: { type: 'array', items: ref(name) }, pagination: ref('Pagination') },
  };
}

import { assert } from '../errors.js';
import { definitions, indexes } from './schema.js';
import {
  migrationName as initialName,
  up as initialUp,
  down as initialDown,
} from '../../../migrations/202610290001-initial.js';
import {
  migrationName as paymentsName,
  up as paymentsUp,
  down as paymentsDown,
} from '../../../migrations/202610290002-settings-payment-methods.js';
import {
  migrationName as ledgerName,
  up as ledgerUp,
  down as ledgerDown,
} from '../../../migrations/202610290003-payments.js';
import {
  migrationName as depositsName,
  up as depositsUp,
  down as depositsDown,
} from '../../../migrations/202610290004-payment-bank-deposits.js';
import {
  migrationName as calendarName,
  up as calendarUp,
  down as calendarDown,
} from '../../../migrations/202610310005-calendar-default-view.js';
import {
  migrationName as deleteName,
  up as deleteUp,
  down as deleteDown,
} from '../../../migrations/202611030006-payment-delete-permission.js';
import {
  migrationName as tariffsName,
  up as tariffsUp,
  down as tariffsDown,
} from '../../../migrations/202611030007-payment-tariffs.js';
import {
  migrationName as chequeNumberName,
  up as chequeNumberUp,
  down as chequeNumberDown,
} from '../../../migrations/202611070008-payment-cheque-number.js';
import {
  migrationName as slipsName,
  up as slipsUp,
  down as slipsDown,
} from '../../../migrations/202611070009-deposit-slips.js';
import {
  migrationName as depositPermissionsName,
  up as depositPermissionsUp,
  down as depositPermissionsDown,
} from '../../../migrations/202611070010-deposit-action-permissions.js';
import {
  migrationName as themeName,
  up as themeUp,
  down as themeDown,
} from '../../../migrations/202612220011-theme-permission.js';
import {
  migrationName as cancellationName,
  up as cancellationUp,
  down as cancellationDown,
} from '../../../migrations/202612230012-split-deposit-cancellation.js';
const migrations = [
  { name: initialName, up: initialUp, down: initialDown },
  { name: paymentsName, up: paymentsUp, down: paymentsDown },
  { name: ledgerName, up: ledgerUp, down: ledgerDown },
  { name: depositsName, up: depositsUp, down: depositsDown },
  { name: calendarName, up: calendarUp, down: calendarDown },
  { name: deleteName, up: deleteUp, down: deleteDown },
  { name: tariffsName, up: tariffsUp, down: tariffsDown },
  { name: chequeNumberName, up: chequeNumberUp, down: chequeNumberDown },
  { name: slipsName, up: slipsUp, down: slipsDown },
  { name: depositPermissionsName, up: depositPermissionsUp, down: depositPermissionsDown },
  { name: themeName, up: themeUp, down: themeDown },
  { name: cancellationName, up: cancellationUp, down: cancellationDown },
];
const knownHistory = (history) =>
  history.length <= migrations.length &&
  history.every((name, index) => name === migrations[index].name);

export async function inspectDatabase(db) {
  const [server] = await db.sequelize.query('SELECT VERSION() AS version, DATABASE() AS db');
  const [tables] = await db.sequelize.query(
    'SELECT TABLE_NAME AS name, ENGINE AS engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME',
  );
  let history = [];
  if (tables.some((t) => t.name.toLowerCase() === 'sequelizemeta')) {
    const [rows] = await db.sequelize.query('SELECT name FROM SequelizeMeta ORDER BY name');
    history = rows.map((r) => r.name);
  }
  return {
    database: server[0].db,
    serverVersion: server[0].version,
    tables,
    history,
    state: tables.length === 0 ? 'vide' : 'non vide',
  };
}
const typeName = (s) =>
  s
    .toUpperCase()
    .replace('INTEGER', 'INT')
    .replace(/(INT|BIGINT|TINYINT|SMALLINT|MEDIUMINT)\(\d+\)/g, '$1')
    .replace(/ BINARY/g, '');
export async function checkSchema(db) {
  const state = await inspectDatabase(db);
  assert(
    state.history.length === migrations.length && knownHistory(state.history),
    'Schéma : historique inconnu ou migrations en attente. Exécuter db:migrate:status.',
    409,
  );
  const qi = db.sequelize.getQueryInterface();
  for (const [table, attributes] of Object.entries(definitions)) {
    assert(
      state.tables.some(
        (t) => t.name.toLowerCase() === table.toLowerCase() && t.engine === 'InnoDB',
      ),
      'Schéma : table absente ou moteur invalide : ' + table,
      409,
    );
    const description = await qi.describeTable(table);
    const all = db.models[table].rawAttributes;
    for (const [field, attribute] of Object.entries(all)) {
      const actual = description[field];
      assert(actual, 'Schéma : colonne absente : ' + table + '.' + field, 409);
      const expected = attribute.type.toSql();
      let typeMatches = typeName(actual.type) === typeName(expected);
      if (expected === 'UUID') typeMatches = /CHAR\(36\)/i.test(actual.type);
      if (expected === 'BOOLEAN') typeMatches = /TINYINT/i.test(actual.type);
      if (expected === 'DATETIME') typeMatches = /^DATETIME/i.test(actual.type);
      assert(
        typeMatches &&
          actual.allowNull === attribute.allowNull &&
          Boolean(actual.primaryKey) === Boolean(attribute.primaryKey),
        'Schéma : type ou nullabilité divergente : ' +
          table +
          '.' +
          field +
          ' attendu=' +
          expected +
          '/' +
          attribute.allowNull +
          ' obtenu=' +
          actual.type +
          '/' +
          actual.allowNull,
        409,
      );
      if (
        attribute.defaultValue !== undefined &&
        typeof attribute.defaultValue !== 'function' &&
        ['string', 'number', 'boolean'].includes(typeof attribute.defaultValue)
      ) {
        assert(
          String(actual.defaultValue) === String(attribute.defaultValue) ||
            (actual.defaultValue !== null &&
              typeof attribute.defaultValue === 'boolean' &&
              Number(actual.defaultValue) === Number(attribute.defaultValue)),
          'Schéma : défaut divergent : ' + table + '.' + field,
          409,
        );
      }
    }
    const foundIndexes = await qi.showIndex(table);
    const wanted = [
      ...(indexes[table] || []),
      ...Object.entries(attributes)
        .filter(([, a]) => a.unique === true)
        .map(([field]) => ({ unique: true, fields: [field] })),
    ];
    for (const index of wanted) {
      assert(
        foundIndexes.some(
          (i) =>
            (!index.unique || i.unique) &&
            i.fields.map((f) => f.attribute).join(',') === index.fields.join(','),
        ),
        'Schéma : index absent : ' + table,
        409,
      );
    }
    const refs = await qi.getForeignKeyReferencesForTable(table);
    for (const [field, attr] of Object.entries(attributes))
      if (attr.references) {
        assert(
          refs.some(
            (r) =>
              r.columnName === field &&
              r.referencedTableName.toLowerCase() === attr.references.model.toLowerCase() &&
              r.referencedColumnName === attr.references.key,
          ),
          'Schéma : clé étrangère absente : ' + table + '.' + field,
          409,
        );
      }
  }
  const lock = await db.models.Locks.count({ where: { name: 'writes' } });
  assert(
    lock === 1 && (await db.models.Settings.count()) === 1,
    'Schéma : données de référence manquantes.',
    409,
  );
  return state;
}
async function withMigrationLock(db, work) {
  // Verrou consultatif conservé par une connexion dédiée pendant les DDL.
  const connection = await db.sequelize.connectionManager.getConnection();
  const query = (sql) =>
    new Promise((resolve, reject) =>
      connection.query(sql, (error, rows) => (error ? reject(error) : resolve(rows))),
    );
  let acquired = false;
  try {
    const rows = await query(
      "SELECT GET_LOCK(CONCAT(DATABASE(), ':osteopilot:migrate'), 0) AS acquired",
    );
    assert(rows[0].acquired === 1, 'Une migration est déjà en cours.', 409);
    acquired = true;
    return await work();
  } finally {
    if (acquired) await query("SELECT RELEASE_LOCK(CONCAT(DATABASE(), ':osteopilot:migrate'))");
    await db.sequelize.connectionManager.releaseConnection(connection);
  }
}

export async function migrate(db) {
  return withMigrationLock(db, async () => {
    const state = await inspectDatabase(db);
    assert(
      knownHistory(state.history) && (state.history.length > 0 || state.tables.length === 0),
      'Schéma : base non vide sans historique reconnu. Diagnostic, sauvegarde et validation humaine obligatoires ; aucune reprise automatique.',
      409,
    );
    for (const migration of migrations.slice(state.history.length)) await migration.up(db);
    return checkSchema(db);
  });
}

export async function undoMigration(db, { confirmDatabase } = {}) {
  const database = db.sequelize.getDatabaseName();
  const isolatedTest =
    db.mode === 'test' &&
    /^osteopilot_test_[a-f0-9]{16}$/.test(database) &&
    process.env.TEST_DATABASE_ISOLATED === database;
  assert(
    db.mode === 'development' || isolatedTest,
    'Retour arrière : réservé au développement et aux tests isolés.',
    403,
  );
  assert(
    confirmDatabase === database,
    'Retour arrière : confirmer le nom exact de la base avec --confirm-database=' + database,
    422,
  );
  return withMigrationLock(db, async () => {
    const state = await inspectDatabase(db);
    assert(
      state.database === database &&
        knownHistory(state.history) &&
        (state.history.length > 0 || state.tables.length === 0),
      'Schéma : retour arrière refusé sur un historique inconnu.',
      409,
    );
    const migration = migrations[state.history.length - 1];
    if (!migration) return { ...state, undone: null };
    // Le diagnostic précède les DDL. L’historique n’est retiré qu’après les opérations.
    await migration.down(db);
    const after = await inspectDatabase(db);
    assert(
      knownHistory(after.history) && after.history.length === state.history.length - 1,
      'Schéma : historique divergent après retour arrière.',
      409,
    );
    return { ...after, undone: migration.name };
  });
}

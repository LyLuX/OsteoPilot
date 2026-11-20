import { EventEmitter } from 'node:events';
import { jest } from '@jest/globals';
import { createEnvironment } from '../src/config/env.js';
import {
  developmentHttpLogging,
  formatHttpLog,
  supportsLogColor,
} from '../src/core/logger/http-logging.js';
import {
  createDatabaseLoggingOptions,
  describeStatement,
  formatDatabaseLog,
} from '../src/core/logger/database-logging.js';

beforeEach(() => jest.replaceProperty(process, 'env', { ...process.env, NO_COLOR: '' }));
afterEach(() => jest.restoreAllMocks());

test('HTTP : route déclarée, statut et durée, sans URL, valeurs, cookies ou patient', () => {
  const emit = jest.fn();
  const response = new EventEmitter();
  response.statusCode = 200;
  const request = {
    method: 'PATCH',
    route: { path: '/api/v1/patients/:id' },
    originalUrl: '/api/v1/patients/private-id?search=patient@example.invalid',
    params: { id: 'private-id' },
    body: { firstName: 'Fictif', password: 'not-a-real-password' },
    headers: { cookie: 'private-cookie' },
  };
  const next = jest.fn();
  developmentHttpLogging(emit)(request, response, next);
  expect(next).toHaveBeenCalledTimes(1);
  response.emit('finish');
  const log = emit.mock.calls[0][0];
  expect(log).toContain('PATCH');
  expect(log).toContain('/api/v1/patients/:id');
  expect(log).toContain('200 OK');
  expect(log).toMatch(/\d+\.\d ms$/);
  expect(log).not.toMatch(/private|Fictif|password|example/);
});
test('route inconnue : aucun chemin contrôlé par le client ; panne de logs sans effet HTTP', () => {
  const response = new EventEmitter();
  response.statusCode = 404;
  const emit = jest.fn();
  developmentHttpLogging(emit)(
    { method: 'GET', originalUrl: '/patient-confidentiel' },
    response,
    () => {},
  );
  response.emit('finish');
  expect(emit.mock.calls[0][0]).toContain('[route inconnue]');
  expect(emit.mock.calls[0][0]).not.toContain('patient-confidentiel');
  const failed = new EventEmitter();
  failed.statusCode = 403;
  developmentHttpLogging(() => {
    throw new Error('Panne');
  })({ method: 'POST' }, failed, () => {});
  expect(() => failed.emit('finish')).not.toThrow();
});
test('SQL : valeurs, commentaires et paramètres après point-virgule masqués', () => {
  const result = describeStatement(
    "Executing (private-transaction): SELECT id FROM Patients WHERE email = 'patient@example.invalid' AND version = 123 AND archived = FALSE /* private-comment */; parameters: ['private-binding']",
  );
  expect(result.operation).toBe('SELECT');
  expect(result.statement).toContain('email = ?');
  expect(result.statement).not.toMatch(/patient@|123|FALSE|private/);
});
test.each(["SELECT 'unterminated-secret", 'SELECT @@unknown', 'x'.repeat(65537), null])(
  'SQL non reconnu masqué entièrement : %p',
  (sql) => {
    expect(describeStatement(sql)).toEqual({ operation: 'UNKNOWN', statement: '[REDACTED]' });
  },
);
test('SQL activable seulement en développement et sans paramètres bruts', () => {
  const emit = jest.fn();
  for (const mode of ['test', 'production'])
    expect(createDatabaseLoggingOptions({ mode, database: { logging: true } }, emit).logging).toBe(
      false,
    );
  expect(
    createDatabaseLoggingOptions({ mode: 'development', database: { logging: false } }, emit)
      .logging,
  ).toBe(false);
  const options = createDatabaseLoggingOptions(
    { mode: 'development', database: { logging: true } },
    emit,
  );
  expect(options.benchmark).toBe(true);
  expect(options.logQueryParameters).toBe(false);
  options.logging("INSERT INTO Patients (firstName) VALUES ('Fictif')", 12);
  expect(emit.mock.calls[0][0]).toBe(
    '[Base] Ajout : patients | 12.0 ms | Champs renseignés : prénom',
  );
  expect(emit.mock.calls[0][0]).not.toContain('Fictif');
  expect(() =>
    createDatabaseLoggingOptions({ mode: 'development', database: { logging: true } }, () => {
      throw new Error();
    }).logging('COMMIT'),
  ).not.toThrow();
});
test('configuration : traces HTTP par défaut en développement, SQL explicites, aucune trace en production', () => {
  const dev = createEnvironment({
    NODE_ENV: 'development',
    JWT_SECRET: 'development-tests-only-random-secret-at-least-32-bytes',
    DATABASE_LOGGING: 'true',
  });
  expect(dev.httpLogging).toBe(true);
  expect(dev.database.logging).toBe(true);
  expect(createEnvironment({ NODE_ENV: 'test', DATABASE_LOGGING: 'true' }).database.logging).toBe(
    false,
  );
  const production = createEnvironment({
    NODE_ENV: 'production',
    JWT_SECRET: 'production-tests-only-random-secret-at-least-32-bytes',
    DATABASE_PASSWORD: 'test-only-not-a-real-password',
    DATABASE_LOGGING: 'true',
    HTTP_LOGGING: 'true',
    APP_PUBLIC_URL: 'https://osteopilot.org',
    CORS_ORIGINS: 'https://osteopilot.org',
  });
  expect(production.httpLogging).toBe(false);
  expect(production.database.logging).toBe(false);
  expect(() => createEnvironment({ NODE_ENV: 'test', DATABASE_LOGGING: 'yes' })).toThrow();
});

test('HTTP : colonnes alignées et couleurs réservées aux terminaux compatibles', () => {
  const record = { method: 'GET', route: '/api/v1/health', status: 200, durationMs: 12.34 };
  const options = { time: new Date('2026-10-29T12:34:56Z') };
  const plain = formatHttpLog(record, options);
  const error = formatHttpLog({ ...record, method: 'DELETE', status: 500 }, options);
  expect(plain.indexOf('/api/')).toBe(error.indexOf('/api/'));
  expect(plain.indexOf('200')).toBe(error.indexOf('500'));
  expect(plain).toMatch(/12\.3 ms$/);
  expect(plain).not.toContain('\x1b');
  for (const [status, code] of [
    [200, 32],
    [302, 36],
    [401, 33],
    [500, 31],
  ]) {
    const colored = formatHttpLog({ ...record, status }, { ...options, color: true });
    expect(colored).toContain('\x1b[' + code + 'm' + status);
    expect(colored.replace(/\x1b\[\d+m/g, '')).toBe(formatHttpLog({ ...record, status }, options));
  }
  expect(supportsLogColor({ isTTY: true }, {})).toBe(true);
  expect(supportsLogColor({ isTTY: false }, {})).toBe(false);
  expect(supportsLogColor({ isTTY: true }, { NO_COLOR: '' })).toBe(false);
  expect(supportsLogColor({ isTTY: true }, { TERM: 'dumb' })).toBe(false);
});

test.each([
  ["SELECT id FROM `Patients` WHERE email = 'patient@example.invalid'", 'Lecture : patients'],
  ['UPDATE `Payments` SET amountCents = 99999', 'Modification : paiements'],
  ["DELETE FROM Sessions WHERE id = 'private-session'", 'Suppression : sessions de connexion'],
  ['SHOW FULL COLUMNS FROM `DepositSlips`', 'Vérification de la structure : bordereaux de dépôt'],
  ['SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES', 'Lecture : structure de la base'],
  ['START TRANSACTION', 'Début de transaction'],
  ['COMMIT', 'Transaction validée'],
  ['ROLLBACK', 'Annulation de transaction'],
  ['SELECT * FROM private_identifier', 'Lecture'],
  [null, 'Requête non reconnue'],
])('traces base : résumé français sans SQL pour %p', (sql, label) => {
  expect(formatDatabaseLog(sql, 2).split(' | ').slice(0, 2).join(' | ')).toBe(
    '[Base] ' + label + ' | 2.0 ms',
  );
});

test('traces base : jointures dédupliquées et aucune valeur, colonne, commentaire ou séquence terminal', () => {
  const sql =
    "Executing (private-id): SELECT u.passwordHash, 'secret' AS private_alias FROM Users AS u JOIN UserRoles AS ur ON u.id = ur.userId JOIN Roles AS r ON ur.roleId = r.id JOIN Users AS u2 ON u2.id = u.id WHERE email = 'private@example.invalid' /* \u001b[31mprivate-comment */; parameters: ['private-binding']";
  expect(formatDatabaseLog(sql, 3.25)).toBe(
    '[Base] Lecture : utilisateurs | 3.3 ms | sélection par email | Avec : rôles',
  );
  expect(formatDatabaseLog('SELECT * FROM `private\u001b[31midentifier`', 1)).toBe(
    '[Base] Lecture | 1.0 ms',
  );
});

test.each([undefined, NaN, Infinity, -1, 'private-duration'])(
  'traces base : durée invalide omise (%p)',
  (duration) => {
    expect(formatDatabaseLog('COMMIT', duration)).toBe('[Base] Transaction validée');
  },
);

test('SQL : filtres, tri et pagination lisibles, sans valeurs personnelles', () => {
  const sql =
    "SELECT * FROM Patients WHERE lastName LIKE 'Fictif%' AND archived = FALSE ORDER BY createdAt DESC LIMIT 25 OFFSET 50";
  expect(formatDatabaseLog(sql, 4)).toBe(
    '[Base] Lecture : patients | 4.0 ms | recherche par nom, patients non archivés | Tri : date de création (plus récents d’abord) | Résultats demandés : 51 à 75',
  );
  expect(formatDatabaseLog('SELECT * FROM Roles LIMIT 10, 5', 1)).toBe(
    '[Base] Lecture : rôles | 1.0 ms | Résultats demandés : 11 à 15',
  );
  expect(formatDatabaseLog('SELECT * FROM Roles LIMIT ? OFFSET ?', 1)).toBe(
    '[Base] Lecture : rôles | 1.0 ms',
  );
});

test('SQL : champs modifiés et paramètres masqués, y compris les secrets', () => {
  const sql =
    "UPDATE Users SET firstName = 'Fictif', passwordHash = 'private-password', csrfHash = 'private-token' WHERE id = 'private-id'";
  expect(formatDatabaseLog(sql, 6)).toBe(
    '[Base] Modification : utilisateurs | 6.0 ms | Champs modifiés : prénom, mot de passe, protection CSRF | sélection par identifiant',
  );
});

test.each([
  ['SELECT * FROM Patients', 96],
  ['INSERT INTO Payments (id) VALUES (?)', 92],
  ['UPDATE Roles SET name = ?', 93],
  ['DELETE FROM Sessions', 91],
  ['ROLLBACK', 91],
])('SQL : couleur de l’opération %p', (sql, code) => {
  const plain = formatDatabaseLog(sql, 3);
  const colored = formatDatabaseLog(sql, 3, { color: true });
  expect(colored).toContain('\x1b[' + code + 'm[Base]');
  expect(colored.replace(/\x1b\[\d+m/g, '')).toBe(plain);
  expect(plain).not.toContain('\x1b');
});

test('SQL : une projection longue conserve les informations utiles et les valeurs restent masquées', () => {
  const sql =
    'SELECT ' +
    Array(400).fill('Users.createdAt').join(', ') +
    " FROM Users WHERE email = 'private@example.invalid' LIMIT 5";
  const log = formatDatabaseLog(sql, 12);
  expect(log).toContain('Lecture : utilisateurs');
  expect(log).toContain('sélection par email');
  expect(log).toContain('5 résultats maximum');
  expect(log).not.toContain('private');
  expect(log).not.toContain('Users.createdAt');
});

test('couleurs : FORCE_COLOR pour les terminaux capturés, NO_COLOR et désactivation respectés', () => {
  expect(supportsLogColor({ isTTY: false }, { FORCE_COLOR: '1' })).toBe(true);
  expect(supportsLogColor({ isTTY: true }, { FORCE_COLOR: '0' })).toBe(false);
  expect(supportsLogColor({ isTTY: true }, { FORCE_COLOR: '1', NO_COLOR: '' })).toBe(false);
  expect(supportsLogColor({ isTTY: true }, { FORCE_COLOR: '1', TERM: 'dumb' })).toBe(false);
});

test.each([
  [
    "SELECT * FROM Payments WHERE method = 'cash' AND bankDeposited = FALSE",
    'mode de paiement : espèces, paiements à déposer',
  ],
  ['SELECT * FROM Patients WHERE archived = 1', 'patients archivés'],
  ['SELECT * FROM Users WHERE active = TRUE', 'comptes actifs'],
  ['SELECT * FROM Roles WHERE system = FALSE', 'rôles personnalisés'],
  ['SELECT * FROM DepositSlips WHERE reconstructed = 0', 'bordereaux originaux'],
])('SQL : critères utiles sans marqueur de masquage pour %p', (sql, detail) => {
  const log = formatDatabaseLog(sql, 2);
  expect(log).toContain(detail);
  expect(log).not.toMatch(/masqu|Paramètres|\?/);
});

test('SQL : comptage et liste restent distincts, la sous-requête ne remplace pas le sujet principal', () => {
  expect(formatDatabaseLog('SELECT COUNT(*) FROM Patients WHERE archived = FALSE', 3)).toBe(
    '[Base] Comptage : patients | 3.0 ms | patients non archivés',
  );
  const log = formatDatabaseLog(
    'SELECT Roles.id, (SELECT COUNT(*) FROM RolePermissions WHERE RolePermissions.roleId = Roles.id) AS permissionCount FROM Roles ORDER BY permissionCount DESC LIMIT 25',
    2,
  );
  expect(log).toContain('[Base] Lecture : rôles');
  expect(log).toContain('Tri : nombre de permissions (décroissant)');
  expect(log).not.toContain('Comptage');
  expect(log).not.toContain('sélection par rôle');
});

test('SQL : les valeurs personnelles et les faux modes de paiement ne sont jamais affichés', () => {
  const log = formatDatabaseLog(
    "SELECT * FROM Patients WHERE email = 'private@example.invalid' AND phone = 'private-phone' AND method = 'private-method' LIMIT 10",
    1,
  );
  expect(log).not.toMatch(/private|masqu|Paramètres|\?/);
  expect(log).toContain('sélection par email');
  expect(log).toContain('10 résultats maximum');
});

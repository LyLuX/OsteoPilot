import { supportsLogColor } from './http-logging.js';

const hiddenStatement = { operation: 'UNKNOWN', statement: '[REDACTED]' };
const operations = new Set([
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'REPLACE',
  'WITH',
  'SHOW',
  'DESCRIBE',
  'EXPLAIN',
  'SET',
  'START',
  'BEGIN',
  'COMMIT',
  'ROLLBACK',
  'SAVEPOINT',
  'RELEASE',
  'CREATE',
  'ALTER',
  'DROP',
  'TRUNCATE',
]);

/** Tokenize MySQL statements, retaining structure but never literal values or comments. */
function analyzeStatement(value) {
  if (typeof value !== 'string' || value.length > 65536) return hiddenStatement;
  const sql = value.replace(/^(?:Executing|Executed) \([^\r\n)]*\):\s*/, '');
  const lexer =
    /(?<space>\s+)|(?<comment>--[^\r\n]*|#[^\r\n]*|\/\*[\s\S]*?\*\/)|(?<literal>(?:[xXbBnN]|_[a-zA-Z0-9]+)?'(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"\\]|\\[\s\S]|"")*"|0[xX][\da-fA-F]+|0[bB][01]+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|\$\d+|:[a-zA-Z_]\w*)|(?<identifier>\x60(?:[^\x60\\]|\\[\s\S]|\x60\x60)*\x60)|(?<word>[a-zA-Z_]\w*)|(?<symbol>[(),.*=<>!+\-/%&|^~?])|(?<end>;)/gy;
  const parts = [];
  const pagination = [];
  const filterValues = new Map();
  let offset = 0;
  while (offset < sql.length) {
    lexer.lastIndex = offset;
    const token = lexer.exec(sql);
    if (!token || (sql.startsWith('/*', offset) && !token.groups.comment)) {
      return hiddenStatement;
    }
    offset = lexer.lastIndex;
    const { space, comment, literal, identifier, word, symbol, end } = token.groups;
    if (end) break; // Sequelize may append bound values after the SQL terminator.
    if (space || comment) continue;
    if (literal && /^\d{1,7}$/.test(token[0]) && /^(LIMIT|OFFSET)$/i.test(parts.at(-1) ?? '')) {
      pagination.push({ kind: parts.at(-1).toUpperCase(), value: Number(token[0]) });
    }
    if (
      literal &&
      /^\d{1,7}$/.test(token[0]) &&
      parts.at(-1) === ',' &&
      parts.at(-2) === '?' &&
      parts.at(-3)?.toUpperCase() === 'LIMIT' &&
      pagination.at(-1)?.kind === 'LIMIT'
    ) {
      pagination.at(-1).kind = 'OFFSET';
      pagination.push({ kind: 'LIMIT', value: Number(token[0]) });
    }
    if (parts.at(-1) === '=') {
      const field = parts.at(-2)?.replace(/^`|`$/g, '');
      const states = {
        active: ['comptes inactifs', 'comptes actifs'],
        archived: ['patients non archivés', 'patients archivés'],
        bankDeposited: ['paiements à déposer', 'paiements déposés'],
        system: ['rôles personnalisés', 'rôles système'],
        reconstructed: ['bordereaux originaux', 'bordereaux reconstitués'],
      };
      const raw = token[0].toUpperCase();
      if (Object.hasOwn(states, field ?? '') && ['0', '1', 'TRUE', 'FALSE'].includes(raw)) {
        filterValues.set(parts.length - 2, states[field][raw === '1' || raw === 'TRUE' ? 1 : 0]);
      }
      const methods = {
        "'cash'": 'espèces',
        "'card'": 'carte',
        "'cheque'": 'chèque',
        "'transfer'": 'virement',
      };
      if (field === 'method' && Object.hasOwn(methods, token[0]))
        filterValues.set(parts.length - 2, 'mode de paiement : ' + methods[token[0]]);
    }
    parts.push(
      literal || /^(?:NULL|TRUE|FALSE)$/i.test(word ?? '') ? '?' : identifier || word || symbol,
    );
  }
  const operation = parts[0]?.toUpperCase();
  if (!operations.has(operation)) return hiddenStatement;
  const statement = parts
    .join(' ')
    .replace(/\s+([,)])/g, '$1')
    .replace(/\s*\.\s*/g, '.');
  return { operation, statement, tokens: parts, pagination, filterValues };
}

export function describeStatement(value) {
  const { operation, statement } = analyzeStatement(value);
  return { operation, statement: statement.slice(0, 2000) };
}

const tableLabels = new Map([
  ['patients', 'patients'],
  ['payments', 'paiements'],
  ['depositslips', 'bordereaux de dépôt'],
  ['users', 'utilisateurs'],
  ['roles', 'rôles'],
  ['permissions', 'permissions'],
  ['userroles', 'attributions des rôles'],
  ['rolepermissions', 'permissions des rôles'],
  ['sessions', 'sessions de connexion'],
  ['loginattempts', 'tentatives de connexion'],
  ['settings', 'paramètres du cabinet'],
  ['auditlogs', 'historique des actions'],
  ['idempotencykeys', 'protection contre les doublons'],
  ['locks', 'verrous de transaction'],
  ['sequelizemeta', 'migrations'],
]);
const operationLabels = {
  SELECT: 'Lecture',
  INSERT: 'Ajout',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
  REPLACE: 'Remplacement',
  WITH: 'Requête',
  SHOW: 'Vérification de la structure',
  DESCRIBE: 'Vérification de la structure',
  EXPLAIN: 'Analyse de la requête',
  SET: 'Configuration de la connexion',
  START: 'Début de transaction',
  BEGIN: 'Début de transaction',
  COMMIT: 'Transaction validée',
  ROLLBACK: 'Annulation de transaction',
  SAVEPOINT: 'Point de reprise de transaction',
  RELEASE: 'Libération du point de reprise',
  CREATE: 'Création de structure',
  ALTER: 'Modification de structure',
  DROP: 'Suppression de structure',
  TRUNCATE: 'Vidage de table',
  UNKNOWN: 'Requête non reconnue',
};

const fieldLabels = new Map(
  Object.entries({
    id: 'identifiant',
    userId: 'utilisateur',
    patientId: 'patient',
    roleId: 'rôle',
    permissionId: 'permission',
    firstName: 'prénom',
    lastName: 'nom',
    name: 'nom',
    email: 'email',
    phone: 'téléphone',
    address: 'adresse',
    active: 'actif',
    archived: 'archivé',
    system: 'rôle système',
    version: 'version',
    date: 'date',
    method: 'mode de paiement',
    amountCents: 'montant',
    bankDeposited: 'déposé en banque',
    chequeNumber: 'numéro de chèque',
    createdAt: 'date de création',
    updatedAt: 'date de modification',
    expiresAt: 'expiration',
    lastActivityAt: 'dernière activité',
    passwordHash: 'mot de passe',
    tokenId: 'jeton',
    csrfHash: 'protection CSRF',
    keyHash: 'clé protégée',
    action: 'action',
    entity: 'catégorie',
    entityId: 'élément',
    count: 'nombre',
    permissionCount: 'nombre de permissions',
    label: 'libellé',
    tariffs: 'tarifs',
    paymentMethods: 'modes de paiement',
    defaultCalendarView: 'vue du calendrier',
    timezone: 'fuseau horaire',
    createdBy: 'auteur',
    reconstructed: 'reconstitué',
    cabinetName: 'nom du cabinet',
    paymentCount: 'nombre de paiements',
    totalCents: 'total',
    items: 'contenu',
    result: 'résultat',
    requestHash: 'empreinte',
    attempts: 'tentatives',
    windowAt: 'début de période',
  }),
);
const fieldName = (token) => fieldLabels.get(token?.replace(/^`|`$/g, ''));
const compact = (values) => [...new Set(values)].slice(0, 5).join(', ');

function queryContext({ tokens = [], statement }) {
  let depth = 0;
  let target = '';
  let counting = false;
  const related = new Set();
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index].toUpperCase();
    if (token === '(') depth++;
    if (token === ')') depth--;
    if (depth !== 0) continue;
    if (!target && token === 'COUNT' && tokens[index + 1] === '(') counting = true;
    if (['FROM', 'INTO', 'UPDATE', 'TABLE', 'JOIN'].includes(token)) {
      const table = tokens[index + 1]?.replace(/^`|`$/g, '').toLowerCase();
      const label = tableLabels.get(table);
      if (!label) continue;
      if (!target && token !== 'JOIN') target = label;
      else if (label !== target && !['userroles', 'rolepermissions'].includes(table))
        related.add(label);
    }
  }
  if (/\bINFORMATION_SCHEMA\b/i.test(statement)) target = 'structure de la base';
  return { target, counting, related };
}

function queryDetails(
  { operation, tokens = [], pagination = [], filterValues = new Map() },
  { related },
) {
  const details = [];
  const filters = [];
  const fields = [];
  const sorting = [];
  let clause = '';
  let depth = 0;
  let subqueryDepth;
  let parentClause;
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    const word = token.toUpperCase();
    if (word === '(') depth++;
    if (word === ')') {
      if (subqueryDepth === depth) {
        subqueryDepth = undefined;
        clause = parentClause;
      }
      depth--;
    }
    if (subqueryDepth !== undefined) continue;
    if (word === 'SELECT' && depth > 0) {
      subqueryDepth = depth;
      parentClause = clause;
      continue;
    }
    if (
      ['WHERE', 'HAVING', 'SET', 'ORDER', 'GROUP', 'LIMIT', 'OFFSET', 'VALUES', 'ON'].includes(word)
    )
      clause = word;
    const label = fieldName(token);
    if (!label) continue;
    const next = tokens[index + 1]?.toUpperCase();
    if (
      ['WHERE', 'HAVING'].includes(clause) &&
      ['=', '<', '>', '!', 'IN', 'LIKE', 'IS', 'BETWEEN'].includes(next)
    ) {
      filters.push(
        filterValues.get(index) ?? (next === 'LIKE' ? 'recherche par ' : 'sélection par ') + label,
      );
    }
    if (clause === 'ORDER' && ['ASC', 'DESC'].includes(next)) {
      const field = token.replace(/^`|`$/g, '');
      sorting.push(
        label +
          (['date', 'createdAt', 'updatedAt'].includes(field)
            ? next === 'DESC'
              ? ' (plus récents d’abord)'
              : ' (plus anciens d’abord)'
            : next === 'DESC'
              ? ' (décroissant)'
              : ' (croissant)'),
      );
    }
    if (
      ((operation === 'UPDATE' && clause === 'SET' && next === '=') ||
        (['INSERT', 'REPLACE'].includes(operation) && clause === '')) &&
      !['id', 'createdAt', 'updatedAt'].includes(token.replace(/^`|`$/g, ''))
    ) {
      fields.push(filterValues.get(index) ?? label);
    }
  }
  if (fields.length)
    details.push(
      (operation === 'UPDATE' ? 'Champs modifiés : ' : 'Champs renseignés : ') + compact(fields),
    );
  if (filters.length) details.push(compact(filters));
  if (related.size) details.push('Avec : ' + compact([...related]));
  if (sorting.length) details.push('Tri : ' + compact(sorting));
  const limit = pagination.find((p) => p.kind === 'LIMIT')?.value;
  const offset = pagination.find((p) => p.kind === 'OFFSET')?.value;
  if (limit !== undefined && offset > 0 && limit > 0)
    details.push(`Résultats demandés : ${offset + 1} à ${offset + limit}`);
  else if (limit !== undefined) details.push(`${limit} résultat${limit > 1 ? 's' : ''} maximum`);
  else if (offset > 0) details.push(`${offset} premiers résultats ignorés`);
  return details;
}

/** Describe the action using known labels and safe state values; omit sensitive parameters. */
export function formatDatabaseLog(sql, durationMs, { color = false } = {}) {
  const record = analyzeStatement(sql);
  const { operation } = record;
  const context = queryContext(record);
  const paint = (value, code) => (color ? `\x1b[${code}m${value}\x1b[0m` : value);
  const code = ['DELETE', 'DROP', 'TRUNCATE', 'ROLLBACK', 'UNKNOWN'].includes(operation)
    ? 91
    : ['INSERT', 'CREATE', 'COMMIT'].includes(operation)
      ? 92
      : ['UPDATE', 'ALTER', 'REPLACE'].includes(operation)
        ? 93
        : ['SELECT', 'WITH', 'EXPLAIN'].includes(operation)
          ? 96
          : 37;
  const duration =
    Number.isFinite(durationMs) && durationMs >= 0
      ? ' | ' + paint(`${durationMs.toFixed(1)} ms`, durationMs >= 100 ? 93 : 37)
      : '';
  const details = queryDetails(record, context);
  const action =
    context.counting && operation === 'SELECT' ? 'Comptage' : operationLabels[operation];
  return (
    paint('[Base] ' + action, code) +
    (context.target ? ' : ' + paint(context.target, 97) : '') +
    duration +
    (details.length ? ' | ' + details.join(' | ') : '')
  );
}

/** Only explicit development SQL logging is allowed. Values and bindings stay hidden. */
export function createDatabaseLoggingOptions(
  { mode, database },
  emit = (line) => process.stdout.write(line + '\n'),
) {
  if (mode !== 'development' || !database.logging)
    return { logging: false, logQueryParameters: false };
  return {
    benchmark: true,
    logQueryParameters: false,
    logging: (sql, durationMs) => {
      try {
        emit(formatDatabaseLog(sql, durationMs, { color: supportsLogColor() }));
      } catch {
        /* Technical traces cannot abort a business transaction. */
      }
    },
  };
}

import { createEnvironment } from '../src/config/env.js';
import { createEmptyDatabase } from '../src/core/database/create-empty-database.js';

try {
  if (process.argv.length !== 2) throw new Error('Arguments non autorisés.');
  const config = createEnvironment(process.env, { databaseOnly: true });
  const result = await createEmptyDatabase(config);
  process.stdout.write(
    result.created
      ? 'Base osteopilot créée vide. Exécuter db:migrate:status avant db:migrate.\n'
      : 'Base osteopilot déjà présente : aucune modification effectuée.\n',
  );
} catch (error) {
  const denied = [
    'ER_ACCESS_DENIED_ERROR',
    'ER_DBACCESS_DENIED_ERROR',
    'ER_SPECIFIC_ACCESS_DENIED_ERROR',
  ].includes(error.code);
  process.stderr.write(
    (denied
      ? 'Création impossible : vérifier les accès MySQL et le droit CREATE du compte local.'
      : 'Création impossible : vérifier MySQL, la configuration .env et lancer db:create sans argument.') +
      '\n',
  );
  process.exitCode = 1;
}

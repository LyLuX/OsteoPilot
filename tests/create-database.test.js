import { jest } from '@jest/globals';
import { createEnvironment } from '../src/config/env.js';
import { createDatabase } from '../src/core/database/database.js';
import { createEmptyDatabase } from '../src/core/database/create-empty-database.js';

const config = {
  mode: 'development',
  database: {
    name: 'osteopilot',
    host: 'localhost',
    port: 3306,
    user: 'local',
    password: 'secret',
  },
};
const fixture = (rows = []) => {
  const connection = {
    execute: jest.fn().mockResolvedValue([rows]),
    query: jest.fn().mockResolvedValue([]),
    end: jest.fn().mockResolvedValue(),
  };
  return { connection, connect: jest.fn().mockResolvedValue(connection) };
};

test('une base existante reste intacte et la connexion est fermée', async () => {
  const { connection, connect } = fixture([{ SCHEMA_NAME: 'osteopilot' }]);
  await expect(createEmptyDatabase(config, { connect })).resolves.toEqual({ created: false });
  expect(connect).toHaveBeenCalledWith({
    host: 'localhost',
    port: 3306,
    user: 'local',
    password: 'secret',
    connectTimeout: 5000,
  });
  expect(connection.query).not.toHaveBeenCalled();
  expect(connection.end).toHaveBeenCalledTimes(1);
});

test('une création concurrente est traitée comme une base déjà présente', async () => {
  const { connection, connect } = fixture();
  connection.query.mockRejectedValue({ code: 'ER_DB_CREATE_EXISTS' });
  await expect(createEmptyDatabase(config, { connect })).resolves.toEqual({ created: false });
  expect(connection.end).toHaveBeenCalledTimes(1);
});

test('une erreur de droits remonte sans empêcher la fermeture', async () => {
  const { connection, connect } = fixture();
  const error = Object.assign(new Error('refus'), { code: 'ER_DBACCESS_DENIED_ERROR' });
  connection.query.mockRejectedValue(error);
  await expect(createEmptyDatabase(config, { connect })).rejects.toBe(error);
  expect(connection.end).toHaveBeenCalledTimes(1);
});

test('un échec du diagnostic ne déclenche aucune création', async () => {
  const { connection, connect } = fixture();
  connection.execute.mockRejectedValue(new Error('diagnostic impossible'));
  await expect(createEmptyDatabase(config, { connect })).rejects.toThrow('diagnostic impossible');
  expect(connection.query).not.toHaveBeenCalled();
  expect(connection.end).toHaveBeenCalledTimes(1);
});

test('noms inattendus et tests non isolés refusés avant connexion', async () => {
  const { connect } = fixture();
  for (const [mode, name] of [
    ['development', 'autre'],
    ['development', 'osteopilot`; DROP DATABASE osteopilot;'],
    ['test', 'osteopilot'],
    ['test', 'osteopilot_test_0123456789abcdef'],
    [undefined, 'osteopilot'],
  ]) {
    await expect(
      createEmptyDatabase(
        {
          ...config,
          mode,
          database: { ...config.database, name },
        },
        { connect },
      ),
    ).rejects.toThrow('Création refusée');
  }
  expect(connect).not.toHaveBeenCalled();
});

test('la clé publique fournie est transmise à mysql2 et Sequelize sans récupération automatique', async () => {
  const key = 'cle-publique-de-test';
  const env = createEnvironment(
    { DATABASE_USER: 'test', DATABASE_SERVER_PUBLIC_KEY: key },
    { databaseOnly: true },
  );
  const { connect } = fixture([{ SCHEMA_NAME: 'osteopilot' }]);
  await createEmptyDatabase(env, { connect });
  const db = createDatabase(env);
  try {
    for (const options of [connect.mock.calls[0][0], db.sequelize.options.dialectOptions]) {
      expect(options.serverPublicKey).toBe(key);
      expect(options.allowPublicKeyRetrieval).toBeUndefined();
    }
  } finally {
    await db.sequelize.close();
  }
});

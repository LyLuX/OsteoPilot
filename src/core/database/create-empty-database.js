import mysql from 'mysql2/promise';

export async function createEmptyDatabase(config, { connect = mysql.createConnection } = {}) {
  const { name, host, port, user, password, serverPublicKey } = config.database;
  const isolatedTest =
    config.mode === 'test' &&
    /^osteopilot_test_[a-f0-9]{16}$/.test(name) &&
    process.env.TEST_DATABASE_ISOLATED === name;
  if (
    !isolatedTest &&
    (!['development', 'production'].includes(config.mode) || name !== 'osteopilot')
  )
    throw new Error('Création refusée : nom de base ou isolation invalide.');

  const connection = await connect({
    host,
    port,
    user,
    password,
    connectTimeout: 5000,
    ...(serverPublicKey && { serverPublicKey }),
  });
  try {
    const [rows] = await connection.execute(
      'SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?',
      [name],
    );
    if (rows.length) return { created: false };
    // Nom strictement validé ; aucun IF NOT EXISTS pour détecter aussi une
    // création concurrente sans modifier la base devenue existante.
    try {
      await connection.query(
        'CREATE DATABASE `' + name + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
      );
    } catch (error) {
      if (error.code === 'ER_DB_CREATE_EXISTS') return { created: false };
      throw error;
    }
    return { created: true };
  } finally {
    await connection.end();
  }
}

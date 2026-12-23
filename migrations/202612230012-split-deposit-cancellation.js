import { randomUUID } from 'node:crypto';

export const migrationName = '202612230012-split-deposit-cancellation.js';
const legacy = 'payments.deposit.cancel';
const individual = 'payments.deposit.cancel.paiement';
const group = 'payments.deposit.cancel.deposit';

export async function up(db) {
  await db.sequelize.transaction(async (transaction) => {
    const { Permissions, RolePermissions } = db.models;
    const rows = await Permissions.findAll({
      attributes: ['id', 'name'],
      where: { name: [legacy, individual, group] },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const old = rows.find((row) => row.name === legacy);
    const single = rows.find((row) => row.name === individual);
    const batch = rows.find((row) => row.name === group);
    if (!old && !(single && batch))
      throw new Error('Permission d’annulation initiale introuvable.');
    if (old) {
      const roles = await RolePermissions.findAll({
        where: { permissionId: old.id },
        attributes: ['roleId'],
        transaction,
      });
      if (!single) await old.update({ name: individual }, { transaction });
      const grouped =
        batch ?? (await Permissions.create({ id: randomUUID(), name: group }, { transaction }));
      // En cas de reprise de la migration 010, conserver les affectations déjà séparées.
      for (const permission of [single, grouped].filter(Boolean)) {
        const assigned = await RolePermissions.findAll({
          attributes: ['roleId'],
          where: { permissionId: permission.id },
          transaction,
        });
        const known = new Set(assigned.map((row) => row.roleId));
        const additions = roles
          .filter((row) => !known.has(row.roleId))
          .map(({ roleId }) => ({ id: randomUUID(), roleId, permissionId: permission.id }));
        if (additions.length) await RolePermissions.bulkCreate(additions, { transaction });
      }
      if (single) {
        await RolePermissions.destroy({ where: { permissionId: old.id }, transaction });
        await old.destroy({ transaction });
      }
    }
    await db.sequelize
      .getQueryInterface()
      .bulkInsert('SequelizeMeta', [{ name: migrationName }], { transaction });
  });
}

export async function down(db) {
  await db.sequelize.transaction(async (transaction) => {
    const { Permissions, RolePermissions } = db.models;
    const find = (name) =>
      Permissions.findOne({
        attributes: ['id', 'name'],
        where: { name },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
    const single = await find(individual);
    const batch = await find(group);
    if (!single || !batch) throw new Error('Permissions d’annulation introuvables.');
    // Ne jamais élargir les droits lors du retour au droit commun.
    const assignments = await RolePermissions.findAll({
      attributes: ['roleId', 'permissionId'],
      where: { permissionId: [single.id, batch.id] },
      transaction,
    });
    const both = new Set(
      assignments.filter((row) => row.permissionId === batch.id).map((row) => row.roleId),
    );
    const singleOnly = assignments
      .filter((row) => row.permissionId === single.id && !both.has(row.roleId))
      .map((row) => row.roleId);
    if (singleOnly.length)
      await RolePermissions.destroy({
        where: { permissionId: single.id, roleId: singleOnly },
        transaction,
      });
    await RolePermissions.destroy({ where: { permissionId: batch.id }, transaction });
    await batch.destroy({ transaction });
    await single.update({ name: legacy }, { transaction });
    await db.sequelize
      .getQueryInterface()
      .bulkDelete('SequelizeMeta', { name: migrationName }, { transaction });
  });
}

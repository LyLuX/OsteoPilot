import { literal } from 'sequelize';

export class RoleRepository {
  constructor(db) {
    this.db = db;
  }
  list({ page, limit }, transaction) {
    return this.db.models.Roles.findAndCountAll({
      attributes: [
        'id',
        'name',
        'system',
        'createdAt',
        [
          literal(
            '(SELECT COUNT(*) FROM `RolePermissions` AS `rp` WHERE `rp`.`roleId` = `Roles`.`id`)',
          ),
          'permissionCount',
        ],
      ],
      include: [
        { model: this.db.models.Permissions, attributes: ['id'], through: { attributes: [] } },
      ],
      distinct: true,
      limit,
      offset: (page - 1) * limit,
      order: [
        [literal('`permissionCount`'), 'DESC'],
        ['createdAt', 'ASC'],
        ['id', 'ASC'],
      ],
      transaction,
    });
  }
}

import { Op } from 'sequelize';

export class HistoryRepository {
  constructor(db) {
    this.models = db.models;
  }
  list(query, transaction) {
    const where = Object.fromEntries(
      ['action', 'entity'].filter((key) => query[key]).map((key) => [key, query[key]]),
    );
    if (query.actorId) where.actorId = query.actorId === 'anonymous' ? null : query.actorId;
    if (query.from || query.to)
      where.createdAt = {
        ...(query.from ? { [Op.gte]: new Date(query.from + 'T00:00:00.000Z') } : {}),
        ...(query.to
          ? { [Op.lt]: new Date(new Date(query.to + 'T00:00:00.000Z').getTime() + 86400000) }
          : {}),
      };
    return this.models.AuditLogs.findAndCountAll({
      attributes: ['id', 'actorId', 'action', 'entity', 'entityId', 'count', 'createdAt'],
      where,
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
      transaction,
    });
  }
  values(field, limit, transaction) {
    return this.models.AuditLogs.findAll({
      attributes: [field],
      group: [field],
      order: [[field, 'ASC']],
      limit,
      raw: true,
      transaction,
    });
  }
  users(ids, transaction) {
    return this.models.Users.findAll({
      attributes: ['id', 'firstName', 'lastName'],
      where: { id: { [Op.in]: ids } },
      transaction,
      raw: true,
    });
  }
}

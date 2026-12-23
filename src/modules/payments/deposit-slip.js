/** Minimal immutable document; independent of subsequent payment/patient changes. */
export function slipItems(rows, method) {
  return [...rows]
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        new Date(b.createdAt) - new Date(a.createdAt) ||
        a.id.localeCompare(b.id),
    )
    .map((row) => slipItem(row, method));
}
const slipItem = (row, method) => ({
  id: row.id,
  version: row.version,
  date: row.date,
  amountCents: row.amountCents,
  chequeNumber: method === 'cheque' ? (row.chequeNumber ?? null) : null,
  patient: { firstName: row.patient.firstName, lastName: row.patient.lastName },
});
// La version évolue uniquement lors des dépôts et de leurs annulations.
// Un redépôt ne doit donc jamais réactiver une ligne du bordereau précédent.
export function cancelledLines(changes, history) {
  const bySlip = new Map();
  for (const line of changes) {
    const audit = history.get(line.paymentId);
    let cancelled;
    if (line.reconstructed) {
      // La migration a enregistré la version au moment de la reprise du lot.
      cancelled = Boolean(audit && new Date(audit.lastCancellation) >= new Date(line.createdAt));
    } else if (line.currentVersion == null) {
      // Une suppression seule ne vaut pas annulation. Le n-ième dépôt porte la version 2n.
      cancelled = Number(audit?.cancellations ?? 0) * 2 >= line.depositVersion;
    } else {
      cancelled = !line.bankDeposited || line.currentVersion > line.depositVersion;
    }
    if (!cancelled) continue;
    if (!bySlip.has(line.slipId)) bySlip.set(line.slipId, new Map());
    bySlip.get(line.slipId).set(line.paymentId, line.amountCents);
  }
  return bySlip;
}

export function slipSummary(row, cancelled = new Map()) {
  let cancelledCents = 0;
  for (const amount of cancelled.values()) cancelledCents += amount;
  return {
    id: row.id,
    method: row.method,
    cabinetName: row.cabinetName,
    createdAt: new Date(row.createdAt).toISOString(),
    paymentCount: row.paymentCount,
    totalCents: Number(row.totalCents),
    reconstructed: Boolean(row.reconstructed),
    cancelledCount: cancelled.size,
    cancelledCents,
    netCents: Number(row.totalCents) - cancelledCents,
  };
}
export const publicSlip = (row, cancelled = new Map()) => ({
  ...slipSummary(row, cancelled),
  items: row.items.map((item) => ({
    ...slipItem(item, row.method),
    cancelled: cancelled.has(item.id),
  })),
});

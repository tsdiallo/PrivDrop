const XOF_PER_EUR = 655.957;

export function assertCents(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError("Montant en centimes invalide");
  }
  return value;
}

export function eurToCents(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new TypeError("Montant EUR invalide");
  }
  return Math.round(value * 100);
}

export function centsToEur(value: number): number {
  return assertCents(value) / 100;
}

export function xofFromEurCents(value: number): number {
  const raw = (assertCents(value) / 100) * XOF_PER_EUR;
  return Math.max(5, Math.ceil(raw / 5) * 5);
}

export function formatEurCents(value: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(assertCents(value) / 100);
}

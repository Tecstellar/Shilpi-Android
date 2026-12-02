export const FREE_PLAN_LIMITS = {
  clients: 20,
  orders: 20,
  gallery: 10,
} as const;

export function isProSubscription(
  tier?: string | null,
  status?: string | null,
  currentPeriodEnd?: string | Date | null
): boolean {
  const normalizedTier = String(tier || 'free').toLowerCase();
  const normalizedStatus = String(status || 'active').toLowerCase();
  const paidTier =
    normalizedTier === 'pro_monthly' ||
    normalizedTier === 'pro_annual' ||
    normalizedTier === 'enterprise';
  const activeStatus = normalizedStatus === 'active' || normalizedStatus === 'trialing';
  if (!paidTier || !activeStatus) return false;
  if (currentPeriodEnd) {
    const endDt = currentPeriodEnd instanceof Date ? currentPeriodEnd : new Date(currentPeriodEnd);
    if (!Number.isNaN(endDt.getTime()) && endDt.getTime() <= Date.now()) {
      return false;
    }
  }
  return true;
}

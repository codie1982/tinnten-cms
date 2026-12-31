/**
 * Kredi yardımcıları (CMS) — USD maliyeti kullanıcıya gösterilen krediye çevirir.
 *
 * Backend Cost.usdToCredits(usd) = round(usd × CREDIT_PER_USD) ile SENKRON.
 * Oran (creditPerUsd) backend'den `GET /system-packages/cms/credit-config` ile
 * gelir (useGetCreditConfigQuery); gelmezse varsayılan 100 (1 kredi = $0.01).
 */

export const DEFAULT_CREDIT_PER_USD = 100;

/** USD → kredi (tam sayı). Backend usdToCredits ile aynı formül. */
export function usdToCredits(usd, creditPerUsd = DEFAULT_CREDIT_PER_USD) {
  const v = Number(usd);
  const rate = Number(creditPerUsd) > 0 ? Number(creditPerUsd) : DEFAULT_CREDIT_PER_USD;
  if (!Number.isFinite(v)) return 0;
  const scaled = v * rate;
  return Math.round(scaled + Math.min(1e-9, Number.EPSILON * Math.abs(scaled)));
}

/** Doğrudan kredi tarifelerinde kesirli kullanım korunur. */
export function formatCredits(n, locale = 'tr-TR') {
  const v = Number(n) || 0;
  try {
    return new Intl.NumberFormat(locale, { maximumFractionDigits: 12 }).format(v);
  } catch {
    return String(v);
  }
}

// Conversation totals cover posted LLM rows only. Legacy references are estimates.
export function conversationCredits(row, creditPerUsd) {
  if (row?.debited != null) return formatCredits(row.debited);
  if (!row?.calls && !row?.usageCalls && !row?.totalCost && !row?.nativeCredits) return '—';
  const estimate = usdToCredits(row.totalCost, creditPerUsd) + Number(row.nativeCredits || 0);
  return estimate > 0 ? '≈ ' + formatCredits(estimate) : '—';
}

const trimOrigin = (value) => value?.trim().replace(/\/+$/, '');

/** Public customer origins. Keep existing deployment overrides during the transition. */
export const PUBLIC_SITE_ORIGIN = trimOrigin(process.env.NEXT_PUBLIC_SITE_URL)
  || trimOrigin(process.env.NEXT_PUBLIC_FRONTEND_URL)
  || 'https://mutiba.com';

export const PUBLIC_PROMO_ORIGIN = trimOrigin(process.env.NEXT_PUBLIC_FRONTEND_URL)
  || PUBLIC_SITE_ORIGIN;

export const PUBLIC_STOREFRONT_ORIGIN = trimOrigin(process.env.NEXT_PUBLIC_STOREFRONT_URL)
  || PUBLIC_SITE_ORIGIN;

/** Public display options for sender identities verified and allowed by the backend. */
export const DEFAULT_MAIL_FROM = process.env.NEXT_PUBLIC_MAIL_FROM?.trim()
  || '"Mutiba" <no-reply@mutiba.com>';

const LEGACY_MAIL_FROM = '"Mutiba" <no-reply@tinten.ai>';

const getSenderAddress = (value) => (/<([^<>]+)>$/.exec(value)?.[1] || value).trim().toLowerCase();

export const DIRECT_MAIL_SENDERS = [...new Set([
  DEFAULT_MAIL_FROM,
  ...(process.env.NEXT_PUBLIC_DIRECT_MAIL_SENDERS || '').split(',').map((sender) => sender.trim()).filter(Boolean),
])];
if (!DIRECT_MAIL_SENDERS.some((sender) => getSenderAddress(sender) === getSenderAddress(LEGACY_MAIL_FROM))) {
  DIRECT_MAIL_SENDERS.push(LEGACY_MAIL_FROM);
}

/** Resolve an inbox handoff to a configured From, preferring an exact saved selection. */
export const findConfiguredMailSender = (value) => {
  const sender = String(value || '').trim();
  if (DIRECT_MAIL_SENDERS.includes(sender)) return sender;
  return DIRECT_MAIL_SENDERS.find((option) => getSenderAddress(option) === getSenderAddress(sender));
};

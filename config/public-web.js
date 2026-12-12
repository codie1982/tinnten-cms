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
  || (PUBLIC_SITE_ORIGIN === 'https://tinten.ai' || PUBLIC_SITE_ORIGIN === 'https://www.tinten.ai'
    ? '"TintenAI" <no-reply@tinten.ai>'
    : '"Mutiba" <no-reply@mutiba.com>');

export const DIRECT_MAIL_SENDERS = [...new Set([
  DEFAULT_MAIL_FROM,
  ...(process.env.NEXT_PUBLIC_DIRECT_MAIL_SENDERS || '').split(',').map((sender) => sender.trim()).filter(Boolean),
])];

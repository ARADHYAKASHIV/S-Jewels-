/**
 * Resolves the canonical site URL from environment variables with a localhost fallback.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const normalized = vercelUrl.replace(/\/+$/, '');
    return normalized.startsWith('http') ? normalized : `https://${normalized}`;
  }

  return 'http://localhost:3000';
}

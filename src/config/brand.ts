const DEFAULT_WHATSAPP_NUMBER = '919876543210';

export const BRAND_CONFIG = {
  name: 'S JEWELL',
  tagline: 'ELEGANCE THAT SPEAKS IN SILVER.',
  email: 'sjewell.ecom@gmail.com',
  domain: 'sjewell.in',
  locale: 'en-IN',
  currency: 'INR',
  currencySymbol: '₹',
  whatsappNumber:
    (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').trim() ||
    DEFAULT_WHATSAPP_NUMBER,
  purityGuarantee: '925 Purity Guarantee & Free Insured Pan-India Shipping',
  copyright: '© 2026 S JEWELL · Crafted in 925 Sterling Silver',
} as const;

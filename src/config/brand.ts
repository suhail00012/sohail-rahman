import { LicenseTier, StoreSettings } from '../types/store';

export interface BrandConfig {
  name: string;
  shortName: string;
  ownerName: string;
  tagline: string;
  heroBadge: string;
  heroTitleStart: string;
  heroTitleHighlight: string;
  heroDescription: string;
  supportEmail: string;
  currencyCode: 'INR';
  currencySymbol: '₹';
  commercialMultiplier: number;
  promoCodes: Record<string, { rate: number; label: string }>;
  stats: Array<{ value: string; label: string }>;
  footerTagline: string;
}

/**
 * Central branding & store defaults.
 * Brand name, tagline, email, and Razorpay Key ID can also be customized live
 * inside the Store Settings panel (persisted in localStorage).
 */
export const BRAND_CONFIG: BrandConfig = {
  name: 'Sohail Rahman Studio',
  shortName: 'SR',
  ownerName: 'Sohail Rahman',
  tagline: 'Spatial Digital Goods & Creative Engineering',
  heroBadge: '2026 Spatial Edition • Interactive 3D Storefront',
  heroTitleStart: 'Crafted 3D Systems &',
  heroTitleHighlight: 'Digital Products',
  heroDescription:
    'Production-grade UI kits, interactive WebGL courses, high-converting templates, and procedural 3D assets built for ambitious designers and engineers.',
  supportEmail: 'hello@sohailrahman.studio',
  currencyCode: 'INR',
  currencySymbol: '₹',
  commercialMultiplier: 2.2,
  promoCodes: {
    STUDIO20: { rate: 0.2, label: '20% Creator Discount' },
    SOHAIL15: { rate: 0.15, label: '15% Launch Offer' },
  },
  stats: [
    { value: '14,200+', label: 'Creators & Teams' },
    { value: '4.94 ★', label: 'Average Rating' },
    { value: 'Instant', label: 'UPI / Card & Download' },
  ],
  footerTagline:
    'Designing modular 3D interfaces, shaders, and developer-first digital goods with precision.',
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  brandName: BRAND_CONFIG.name,
  shortName: BRAND_CONFIG.shortName,
  tagline: BRAND_CONFIG.tagline,
  supportEmail: BRAND_CONFIG.supportEmail,
  razorpayKeyId:
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string | undefined> }).env
        ?.VITE_RAZORPAY_KEY_ID) ||
    '',
};

export function getLicensePrice(basePrice: number, license: LicenseTier): number {
  if (license === 'commercial') {
    return Math.round(basePrice * BRAND_CONFIG.commercialMultiplier);
  }
  return Math.round(basePrice);
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
